import { readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { loadCliConfig } from '../shared/config.js'

try {
  await main()
} catch (error) {
  console.error(`SVG fix failed: ${error.message}`)
  process.exitCode = 1
}

async function collectSvgFiles(input, files, visited) {
  if (visited.has(input)) {
    return
  }

  visited.add(input)
  const inputStat = await stat(input)

  if (inputStat.isFile() && path.extname(input).toLowerCase() === '.svg') {
    files.add(input)
    return
  }

  if (!inputStat.isDirectory()) {
    return
  }

  const entries = await readdir(input, { withFileTypes: true })

  for (const entry of entries.sort((first, second) => first.name.localeCompare(second.name))) {
    const entryPath = path.join(input, entry.name)

    if (entry.isDirectory()) {
      await collectSvgFiles(entryPath, files, visited)
    } else if (entry.isFile() && path.extname(entry.name).toLowerCase() === '.svg') {
      files.add(entryPath)
    }
  }
}

async function main() {
  const { config, root } = await loadCliConfig()
  const options = config.svgFix
  if (!options?.paths?.length) {
    throw new Error('Set svgFix.paths in cli.config.ts to at least one SVG file or directory')
  }

  const files = new Set()
  const visited = new Set()

  for (const input of options.paths) {
    await collectSvgFiles(await realpath(path.resolve(root, input)), files, visited)
  }

  const svgFiles = [...files]

  if (svgFiles.length === 0) {
    console.log('No SVG files found in the supplied paths')
    return
  }

  const { convertSvg } = await import('./convert.js')
  let changed = 0
  let failed = 0

  console.log(`Fixing ${svgFiles.length} SVG file(s) in place`)

  for (const [index, source] of svgFiles.entries()) {
    const relativePath = path.relative(process.cwd(), source)

    try {
      const original = await readFile(source, 'utf8')
      const diagnostics = []
      const fixed = convertSvg(original, {
        onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
      })
      for (const diagnostic of diagnostics) {
        if (diagnostic.level === 'warning' || options.verbose) {
          console.warn(`  ${diagnostic.level}: ${diagnostic.code}: ${diagnostic.message}`)
        }
      }
      if (fixed === original) {
        console.log(`[${index + 1}/${svgFiles.length}] unchanged: ${relativePath}`)
        continue
      }
      await writeFile(source, fixed)
      changed += 1
    } catch (error) {
      failed += 1
      console.error(`[${index + 1}/${svgFiles.length}] failed: ${relativePath}: ${error.message}`)
      continue
    }

    console.log(`[${index + 1}/${svgFiles.length}] ${relativePath}`)
  }

  console.log(
    `Fixed ${changed} SVG file(s); unchanged ${svgFiles.length - changed - failed}${failed ? `; failed ${failed}` : ''}`,
  )
  if (failed > 0) {
    process.exitCode = 1
  }
}
