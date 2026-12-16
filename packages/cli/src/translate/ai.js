export async function translateBatch(strings, options, { generateText, productContext }) {
  const { componentContext = '', sourceLocale = 'en', targetLocales = [] } = options ?? {}

  if (!Array.isArray(strings) || strings.length === 0) {
    return Object.fromEntries(targetLocales.map((locale) => [locale, {}]))
  }

  const contents = buildContents(strings, sourceLocale, targetLocales, componentContext)
  const systemInstruction = buildSystemInstruction(productContext)
  const maxRetries = 3

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const raw = await generateText({ contents, systemInstruction })

    try {
      const parsed = safeParse(raw)
      return normalizeTranslations(parsed, strings, targetLocales)
    } catch (error) {
      console.warn(`Invalid translation response on attempt ${attempt}/${maxRetries}`)

      if (attempt === maxRetries) {
        throw new Error('Translation failed after retries', { cause: error })
      }
    }
  }

  return Object.fromEntries(targetLocales.map((locale) => [locale, {}]))
}

function bracePlaceholders(text) {
  return JSON.stringify((text.match(/\{(?:[A-Z_][\w-]*|\d+)\}/gi) ?? []).sort())
}

function buildContents(strings, sourceLocale, targetLocales, componentContext) {
  const payload = strings.map((item) => ({
    component: item.component || extractComponent(item.filePath),
    key: item.key,
    text: item.text,
    type: detectType(item.text),
  }))

  return [
    `Source locale: ${sourceLocale}`,
    `Target locales: ${targetLocales.join(', ')}`,
    '',
    'Component context for translators:',
    componentContext || 'No extra component context available.',
    '',
    'Return this exact schema:',
    '{',
    '  "pl": { "some.key": "..." },',
    '  "ru": { "some.key": "..." }',
    '}',
    '',
    'Input strings:',
    JSON.stringify(payload, null, 2),
  ].join('\n')
}

function buildSystemInstruction(productContext) {
  return [
    'You are a professional localization engine for user interfaces.',
    '',
    'PRODUCT CONTEXT:',
    productContext,
    '',
    'RULES:',
    '- Return only raw JSON.',
    '- Preserve JSON shape exactly.',
    '- Do not omit keys or locales.',
    '- Never remove words, qualifiers, examples, slang, or awkward fragments from the source.',
    '- Preserve the full meaning of the source even if the text is clumsy, ungrammatical, explicit, or repetitive.',
    '- If the source contains an unusual word or phrase, translate it or preserve it, but do not silently drop it.',
    '- Preserve placeholders like {count}, {price}, %s, :name, \\n and HTML tags.',
    '- Do not translate product or brand names unless source text clearly localizes them.',
    '- Keep short labels concise only when the source itself is short. Do not compress longer messages.',
  ].join('\n')
}

function cleanJson(text) {
  return text
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim()
}

function detectType(text) {
  if (text.length <= 12) {
    return 'short_ui'
  }
  if (text.includes('?')) {
    return 'question'
  }
  if (text.includes('{') || text.includes('%')) {
    return 'template'
  }
  return 'text'
}

function extractComponent(filePath) {
  if (!filePath) {
    return 'Unknown'
  }

  const parts = filePath.split('/').filter(Boolean)
  const file = parts[parts.length - 2] || parts[parts.length - 1]

  return file || 'Unknown'
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/)
  return match ? match[0] : text
}

function normalizeTranslations(parsed, strings, targetLocales) {
  const result = {}

  for (const locale of targetLocales) {
    const localeValues = parsed?.[locale]

    if (!localeValues || typeof localeValues !== 'object' || Array.isArray(localeValues)) {
      throw new Error(`Invalid locale block: ${locale}`)
    }

    result[locale] = {}

    for (const { key, text } of strings) {
      const value = localeValues[key]

      if (typeof value !== 'string') {
        throw new Error(`Missing translation for ${locale}.${key}`)
      }

      if (bracePlaceholders(text) !== bracePlaceholders(value)) {
        throw new Error(`Brace placeholders changed for ${locale}.${key}`)
      }

      result[locale][key] = value.trim()
    }
  }

  return result
}

function safeParse(text) {
  const cleaned = extractJson(cleanJson(text))
  return JSON.parse(cleaned)
}
