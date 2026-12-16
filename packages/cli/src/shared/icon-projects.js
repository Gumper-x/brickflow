import { parse as parseCode } from '@babel/parser'
import traverseModule from '@babel/traverse'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { loadCliConfig } from './config.js'

const traverse = traverseModule.default || traverseModule

export function literalValue(node) {
  return node?.type === 'StringLiteral' ? node.value : null
}

export function objectValue(object, key) {
  if (object?.type !== 'ObjectExpression') {
    return null
  }
  return (
    object.properties.find((item) => item.type === 'ObjectProperty' && propertyName(item.key) === key)?.value ??
    null
  )
}

export function parseScript(source, file, jsx = false, lineOffset = 0) {
  try {
    return parseCode(source, { plugins: jsx ? ['typescript', 'jsx'] : ['typescript'], sourceType: 'unambiguous' })
  } catch (error) {
    if (error.loc) {
      throw new Error(
        `Cannot parse ${file}:${error.loc.line + lineOffset}:${error.loc.column + 1}: ${error.message}`,
        { cause: error },
      )
    }
    throw error
  }
}

export function propertyName(node) {
  if (!node) {
    return null
  }
  if (node.type === 'Identifier') {
    return node.name
  }
  if (node.type === 'StringLiteral') {
    return node.value
  }
  return null
}

export async function runIconCheck(section, check) {
  const { config, root } = await loadCliConfig()
  const apps = config[section]?.apps

  if (!apps?.length) {
    throw new Error(`Set ${section}.apps in cli.config.ts to at least one Nuxt project path`)
  }

  for (const app of apps) {
    const appDir = path.resolve(root, app)
    console.log(`
◆ ${app}`)

    try {
      const options = await readAppIconOptions(appDir)
      if (!(await check(appDir, options))) {
        process.exitCode = 1
      }
    } catch (error) {
      console.error(`${app}: ${error instanceof Error ? error.message : String(error)}`)
      process.exitCode = 1
    }
  }
}

async function readAppIconOptions(appDir) {
  const nuxtConfigPath = path.join(appDir, 'nuxt.config.ts')
  const nuxtConfig = parseScript(await readFile(nuxtConfigPath, 'utf8'), nuxtConfigPath)
  const options = readNuxtIconOptions(nuxtConfig, appDir)

  if (!options.iconsPath) {
    throw new Error(`brickflowUi.iconsPath must be a string literal or join(currentDir, ...) in ${nuxtConfigPath}`)
  }

  return { ...options, iconsDir: path.resolve(appDir, options.iconsPath) }
}

function readNuxtIconOptions(ast, configDir) {
  let options = {}
  const declarations = new Map()
  traverse(ast, {
    VariableDeclarator({ node }) {
      if (node.id.type === 'Identifier') {
        declarations.set(node.id.name, node.init)
      }
    },
  })

  const isImportMetaUrl = (node) =>
    node?.type === 'MemberExpression' &&
    propertyName(node.property) === 'url' &&
    node.object.type === 'MetaProperty' &&
    node.object.meta.name === 'import' &&
    node.object.property.name === 'meta'
  const isCurrentDir = (node, seen = new Set()) => {
    if (node?.type === 'Identifier') {
      if (seen.has(node.name)) {
        return false
      }
      seen.add(node.name)
      return isCurrentDir(declarations.get(node.name), seen)
    }
    if (node?.type === 'MemberExpression') {
      return propertyName(node.property) === 'dirname' && node.object.type === 'MetaProperty'
    }
    if (node?.type !== 'CallExpression' || node.callee.type !== 'Identifier') {
      return false
    }
    if (node.callee.name === 'dirname') {
      const argument = node.arguments[0]
      return (
        argument?.type === 'CallExpression' &&
        argument.callee.type === 'Identifier' &&
        argument.callee.name === 'fileURLToPath' &&
        isImportMetaUrl(argument.arguments[0])
      )
    }
    return (
      node.callee.name === 'fileURLToPath' &&
      node.arguments[0]?.type === 'NewExpression' &&
      node.arguments[0].callee.type === 'Identifier' &&
      node.arguments[0].callee.name === 'URL' &&
      literalValue(node.arguments[0].arguments[0]) === '.' &&
      isImportMetaUrl(node.arguments[0].arguments[1])
    )
  }
  const iconPath = (node) => {
    const literal = literalValue(node)
    if (literal !== null) {
      return literal
    }
    if (
      node?.type !== 'CallExpression' ||
      node.callee.type !== 'Identifier' ||
      node.callee.name !== 'join' ||
      node.arguments.length < 2 ||
      !isCurrentDir(node.arguments[0])
    ) {
      return null
    }
    const segments = node.arguments.slice(1).map(literalValue)
    return segments.includes(null) ? null : path.join(configDir, ...segments)
  }
  traverse(ast, {
    CallExpression({ node }) {
      if (node.callee.type !== 'Identifier' || node.callee.name !== 'defineNuxtConfig') {
        return
      }
      const brickflowUi = objectValue(node.arguments[0], 'brickflowUi')
      const componentDirs = objectValue(node.arguments[0], 'components')
      const appComponentDirs =
        componentDirs?.type === 'ArrayExpression'
          ? componentDirs.elements
              .filter((entry) => entry?.type === 'ObjectExpression')
              .map((entry) => ({
                path: literalValue(objectValue(entry, 'path')),
                prefix: literalValue(objectValue(entry, 'prefix')),
              }))
              .filter((entry) => entry.path)
          : [{ path: '~/components/', prefix: null }]
      options = {
        appComponentDirs,
        componentPrefix: literalValue(objectValue(brickflowUi, 'componentPrefix')),
        configPath: literalValue(objectValue(brickflowUi, 'configPath')),
        iconsPath: iconPath(objectValue(brickflowUi, 'iconsPath')),
      }
    },
  })
  return options
}
