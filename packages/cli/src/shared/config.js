import { existsSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { resolveWorkspaceRoot } from './workspace-root.js'

const isString = (value) => typeof value === 'string' && value.trim().length > 0
const isStringList = (value) => Array.isArray(value) && value.every(isString)
const isBoolean = (value) => typeof value === 'boolean'
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

const sections = {
  avif: { pattern: isString },
  componentUnused: { app: isString, root: isString },
  iconDuplicate: { apps: isStringList },
  iconUnused: { apps: isStringList },
  latest: { filters: isStringList },
  svgFix: { paths: isStringList, verbose: isBoolean },
  translate: {
    apiKey: (value) => typeof value === 'string',
    apps: isStringList,
    locales: isStringList,
    model: isString,
    productContext: isString,
    provider: (value) => value === 'google' || value === 'openrouter',
  },
  types: {
    outputFile: isString,
    paths: isStringList,
    replacePattern: (value) => isString(value) || value instanceof RegExp,
    typeName: isString,
  },
}

let configPromise

export function loadCliConfig(configPath) {
  configPromise ??= readCliConfig(configPath)
  return configPromise
}

async function readCliConfig(configPath) {
  const file = configPath ? path.resolve(configPath) : path.join(resolveWorkspaceRoot(), 'cli.config.ts')
  const root = path.dirname(file)

  if (!existsSync(file)) {
    if (configPath) {
      throw new Error(`CLI config file not found: ${file}`)
    }

    return { config: {}, root }
  }

  const { default: config } = await import(pathToFileURL(file).href)
  if (!isObject(config)) {
    throw new Error(`${file} must export a default configuration object`)
  }

  for (const [section, options] of Object.entries(config)) {
    if (!Object.hasOwn(sections, section) || !isObject(options)) {
      throw new Error(`Invalid config section "${section}" in ${file}`)
    }

    const schema = sections[section]
    for (const [name, value] of Object.entries(options)) {
      if (!Object.hasOwn(schema, name) || !schema[name](value)) {
        throw new Error(`Invalid config option "${section}.${name}" in ${file}`)
      }
    }
  }

  return { config, root }
}
