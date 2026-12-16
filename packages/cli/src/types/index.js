import { readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { loadCliConfig } from '../shared/config.js'

const { config, root } = await loadCliConfig()
const options = config.types

if (!options?.paths?.length || !options.typeName || !options.outputFile || !options.replacePattern) {
  throw new Error('Set types.paths, types.typeName, types.outputFile and types.replacePattern in cli.config.ts')
}

const inputDirs = options.paths.map((inputPath) => path.resolve(root, inputPath))
const outputFile = path.resolve(root, options.outputFile)
const replacePattern = parseReplacePattern(options.replacePattern)
const entries = inputDirs
  .flatMap((inputDir) =>
    readdirSync(inputDir)
      .filter((entry) => statSync(path.join(inputDir, entry)).isFile())
      .map((entry) => ({ entry, inputDir })),
  )
  .sort((first, second) => {
    const entryComparison = first.entry.localeCompare(second.entry)

    if (entryComparison !== 0) {
      return entryComparison
    }

    return first.inputDir.localeCompare(second.inputDir)
  })

const typeValues = new Set(entries.map(({ entry }) => applyReplacePattern(entry, replacePattern)).filter(Boolean))

if (typeValues.size === 0) {
  throw new Error(`No type values generated from: ${inputDirs.join(', ')}`)
}

const declaration = `declare type ${options.typeName} = ${[...typeValues].map((value) => `'${value}'`).join(' | ')}\n`
writeFileSync(outputFile, declaration, 'utf8')

console.log(`✅ Types generated for ${options.typeName}`)
console.log(`   input:  ${inputDirs.join(', ')}`)
console.log(`   output: ${outputFile}`)

function applyReplacePattern(value, pattern) {
  if (pattern instanceof RegExp) {
    return value.replace(pattern, '')
  }

  return value.replaceAll(pattern, '')
}

function parseReplacePattern(value) {
  if (value instanceof RegExp) {
    return value
  }

  const match = value.match(/^\/([\s\S]*)\/([dgimsuvy]*)$/)

  if (match) {
    return new RegExp(match[1], match[2])
  }

  return value
}
