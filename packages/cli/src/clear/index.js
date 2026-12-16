import { readdir, rm } from 'node:fs/promises'
import path from 'node:path'

import { resolveWorkspaceRoot } from '../shared/workspace-root.js'

const directories = new Set(['.nuxt', 'dist', 'node_modules'])
const files = new Set(['.DS_Store', 'package-lock.json', 'pnpm-lock.yaml'])
const root = resolveWorkspaceRoot()

if (root === path.parse(root).root) {
  throw new Error('Run brick clear from a project directory.')
}

console.log(`Clearing generated files in ${root}`)
const totalRemoved = await clearDirectory(root)
console.log(`Removed ${totalRemoved} path(s).`)

async function clearDirectory(directory) {
  let removed = 0

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === '.git') {
      continue
    }

    const target = path.join(directory, entry.name)
    const isDirectory = entry.isDirectory()
    const isLink = entry.isSymbolicLink()
    const shouldRemove =
      (directories.has(entry.name) && (isDirectory || isLink)) ||
      (files.has(entry.name) && (entry.isFile() || isLink))

    if (shouldRemove) {
      await rm(target, { force: true, maxRetries: 3, recursive: true })
      console.log(path.relative(root, target))
      removed += 1
    } else if (isDirectory && !isLink) {
      removed += await clearDirectory(target)
    }
  }

  return removed
}
