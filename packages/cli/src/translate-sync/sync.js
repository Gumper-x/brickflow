import fs from 'fs'
import { globSync } from 'glob'
import path from 'path'

import {
  compileVueToJS,
  extractStrings,
  getTranslateApps,
  getTranslationPaths,
  listWorkspaceFiles,
  sortObjectKeys,
  stringifySortedJson,
} from '../translate/utils.js'

export function syncTranslations(workspaceRoot) {
  const activeTranslationDirs = new Set()
  const cleanupRoots = new Set(
    globSync(
      getTranslateApps().map((dir) => `${dir}/script-translate`),
      { absolute: true, cwd: workspaceRoot },
    ),
  )

  const files = listWorkspaceFiles(workspaceRoot)
    .filter((file) => /\.(?:js|ts|vue)$/.test(file) && !file.endsWith('.d.ts'))
    .filter((file) => getTranslationPaths(file))
  const progress = createProgress(files.length)
  let failed = 0

  for (const file of files) {
    try {
      processFile(file, { activeTranslationDirs, cleanupRoots })
    } catch (error) {
      console.error('\n❌ error:', file, error)
      failed += 1
    }
    progress(file)
  }

  process.stdout.write('\n')
  if (failed > 0) {
    throw new Error(`Could not sync translations for ${failed} source file(s)`)
  }

  cleanupTranslationDirs(cleanupRoots, activeTranslationDirs)
  console.log('✅ Done')
}

function cleanupTranslationDirs(cleanupRoots, activeTranslationDirs) {
  for (const rootDir of cleanupRoots) {
    if (!fs.existsSync(rootDir)) {
      continue
    }

    for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        continue
      }

      const targetDir = path.resolve(rootDir, entry.name)

      if (!activeTranslationDirs.has(targetDir)) {
        removeDir(targetDir)
      }
    }
  }
}

function createProgress(total) {
  let done = 0
  const start = Date.now()

  return function update(currentFile) {
    done += 1

    const percent = total === 0 ? 100 : Math.round((done * 100) / total)
    const filled = Math.round(percent / 5)
    const empty = 20 - filled

    const elapsed = ((Date.now() - start) / 1000).toFixed(1)
    const shortName = currentFile.split('/').slice(-3).join('/')

    process.stdout.write(
      `\r⚙️  Processing: [${'█'.repeat(filled)}${' '.repeat(empty)}] ` +
        `${percent}% (${done}/${total}) ` +
        `⏱ ${elapsed}s ` +
        `\x1b[90m${shortName}\x1b[0m\x1b[K`,
    )
  }
}

function detectEol(filePath) {
  if (!fs.existsSync(filePath)) {
    return '\n'
  }

  const text = fs.readFileSync(filePath, 'utf-8')
  return text.includes('\r\n') ? '\r\n' : '\n'
}

function ensureSortedJsonFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return false
  }

  const currentText = fs.readFileSync(filePath, 'utf-8')
  const parsed = JSON.parse(currentText)
  const sortedText = stringifySortedJson(parsed)

  if (normalizeJsonEol(currentText) === normalizeJsonEol(sortedText)) {
    return false
  }

  writeTextPreservingEol(filePath, sortedText)
  return true
}

function ensureSortedTranslationJsons(baseDir, samplePath) {
  const filesToCheck = [samplePath, path.resolve(baseDir, 'ai-context.json'), path.resolve(baseDir, 'data.json')]

  for (const filePath of filesToCheck) {
    try {
      if (ensureSortedJsonFile(filePath)) {
        console.log('\n🔤 Sorted keys:', filePath)
      }
    } catch (error) {
      console.error('\n❌ invalid translation json:', filePath, error)
    }
  }
}

function normalizeJsonEol(content) {
  return String(content).replace(/\r\n/g, '\n')
}

function processFile(filePath, state) {
  const source = fs.readFileSync(filePath, 'utf-8')
  const code = filePath.endsWith('.vue') ? compileVueToJS(source, filePath) : source
  writeTranslations(filePath, extractStrings(code, filePath), state)
}

function removeDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { force: true, recursive: true })
  }
}

function writeTextPreservingEol(filePath, content) {
  const eol = detectEol(filePath)
  const normalized = String(content).replace(/\r?\n/g, eol)
  fs.writeFileSync(filePath, normalized, 'utf-8')
}

function writeTranslations(id, strings, { activeTranslationDirs, cleanupRoots }) {
  const paths = getTranslationPaths(id)

  if (!paths) {
    return
  }

  const { baseDir, isComponent, isLayout, isPage, isScript, samplePath } = paths

  if (isPage || isLayout || isScript) {
    cleanupRoots.add(path.dirname(baseDir))
  }

  if (strings.size === 0) {
    if (isComponent || isPage || isLayout || isScript) {
      removeDir(baseDir)
    }
    return
  }

  if (isPage || isLayout || isScript) {
    activeTranslationDirs.add(baseDir)
  }

  fs.mkdirSync(baseDir, { recursive: true })

  let prev = {}

  if (fs.existsSync(samplePath)) {
    try {
      prev = JSON.parse(fs.readFileSync(samplePath, 'utf-8'))
    } catch {
      prev = {}
    }
  }

  const next = {}

  for (const [key, value] of strings) {
    next[key] = value
  }

  const sortedNext = sortObjectKeys(next)
  const isSame =
    Object.keys(prev).length === Object.keys(sortedNext).length &&
    Object.keys(prev).every((key) => prev[key] === sortedNext[key])

  if (!isSame) {
    writeTextPreservingEol(samplePath, stringifySortedJson(sortedNext))
    console.log('\n🧪 Updated:', samplePath)
  }

  ensureSortedTranslationJsons(baseDir, samplePath)
}
