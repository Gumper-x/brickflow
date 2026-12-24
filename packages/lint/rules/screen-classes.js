// useScreen() ranges from narrow to wide. The Tailwind variants of the same names mean
// "this range and narrower", so a run of hidden ranges is "below the top one, not below the bottom one".
const SCREENS = ['ms', 'mb', 'tb', 'lp', 'dk']
// Combined ranges of useScreen(): `screen.mobile` is `screen.ms || screen.mb`.
const ALIASES = { mobile: ['ms', 'mb'] }
const BELOW_VARIANTS = ['ms:', 'mb:', 'tb:', 'lp:', '']
const ABOVE_VARIANTS = ['', 'not-ms:', 'not-mb:', 'not-tb:', 'dk:']
const CONDITION_DIRECTIVES = new Set(['else-if', 'if', 'show'])
const HIDDEN_CLASS = /^(?:(?:not-)?(?:ms|mb|tb|lp|dk):)+hidden!$/

// Returns the screen keys of `screen.a || screen.b || …`, or null when the condition is anything else.
function collectKeys(node, keys = new Set()) {
  if (node.type === 'LogicalExpression' && node.operator === '||') {
    return collectKeys(node.left, keys) && collectKeys(node.right, keys)
  }
  if (isScreenMember(node) && SCREENS.includes(node.property.name)) {
    keys.add(node.property.name)
    return keys
  }
  if (isScreenMember(node) && Object.hasOwn(ALIASES, node.property.name)) {
    ALIASES[node.property.name].forEach((key) => keys.add(key))
    return keys
  }
  return null
}

function expectedClasses(shown) {
  const classes = []
  let from = -1
  SCREENS.forEach((key, index) => {
    if (!shown.has(key) && from === -1) {
      from = index
    }
    if (from !== -1 && (shown.has(key) || index === SCREENS.length - 1)) {
      classes.push(hiddenClass(from, shown.has(key) ? index - 1 : index))
      from = -1
    }
  })
  return classes
}

function hiddenClass(from, to) {
  return `${BELOW_VARIANTS[to]}${ABOVE_VARIANTS[from]}hidden!`
}

function isScreenMember(node) {
  return (
    node.type === 'MemberExpression' &&
    !node.computed &&
    node.object.type === 'Identifier' &&
    node.object.name === 'screen' &&
    node.property.type === 'Identifier'
  )
}

function mentionsScreen(node) {
  if (!node || typeof node.type !== 'string') {
    return false
  }
  if (isScreenMember(node)) {
    return true
  }
  return Object.entries(node).some(([key, value]) => {
    if (key === 'parent' || !value || typeof value !== 'object') {
      return false
    }
    return Array.isArray(value) ? value.some((child) => mentionsScreen(child)) : mentionsScreen(value)
  })
}

const rule = {
  create(context) {
    const sourceCode = context.sourceCode

    return sourceCode.parserServices.defineTemplateBodyVisitor({
      VElement(element) {
        const attributes = element.startTag.attributes
        const condition = attributes.find(
          (attribute) => attribute.directive && CONDITION_DIRECTIVES.has(attribute.key.name.name),
        )
        const expression = condition?.value?.expression

        if (!expression || !mentionsScreen(expression)) {
          return
        }

        const keys = collectKeys(expression)
        if (!keys) {
          context.report({ messageId: 'complex', node: condition })
          return
        }

        const expected = expectedClasses(keys)
        const classAttribute = attributes.find(
          (attribute) => !attribute.directive && attribute.key.name === 'class',
        )
        const tokens = classAttribute?.value?.value.split(/\s+/).filter(Boolean) ?? []
        const actual = tokens.filter((token) => HIDDEN_CLASS.test(token))

        if (actual.length === expected.length && expected.every((token) => actual.includes(token))) {
          return
        }

        context.report({
          data: { expected: expected.join(' ') },
          fix(fixer) {
            const value = [...tokens.filter((token) => !HIDDEN_CLASS.test(token)), ...expected].join(' ')
            return classAttribute
              ? fixer.replaceText(classAttribute, `class="${value}"`)
              : fixer.insertTextAfter(condition, ` class="${value}"`)
          },
          messageId: 'mismatch',
          node: classAttribute ?? condition,
        })
      },
    })
  },
  meta: {
    docs: { description: 'Keep the hiding classes of an element in sync with its v-if="screen.…" condition' },
    fixable: 'code',
    messages: {
      complex:
        'Screen conditions may only be `screen.a || screen.b` (`screen.mobile` included); put other conditions on a separate element.',
      mismatch: 'This screen condition needs exactly these classes: {{ expected }}',
    },
    schema: [],
    type: 'problem',
  },
}

export default rule
