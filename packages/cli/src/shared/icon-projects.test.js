import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../../index.mjs', import.meta.url))
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>'

test('checks icon projects independently and continues after findings and project errors', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'brick-icon-projects-'))
  const put = (name, content) => {
    const file = path.join(root, name)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, content)
  }

  try {
    put(
      'cli.config.ts',
      `const apps = ['./apps/first', './apps/missing', './apps/second']
export default { iconDuplicate: { apps }, iconUnused: { apps } }`,
    )
    put('apps/first/nuxt.config.ts', "export default defineNuxtConfig({ brickflowUi: { iconsPath: './svg' } })")
    put(
      'apps/second/nuxt.config.ts',
      "export default defineNuxtConfig({ brickflowUi: { iconsPath: join(import.meta.dirname, 'assets', 'icons') } })",
    )
    put('apps/first/svg/alpha.svg', svg)
    put('apps/first/svg/beta.svg', svg)
    put('apps/second/assets/icons/alpha.svg', svg)
    put('apps/second/pages/index.vue', '<template><BrickIcon name="alpha" /></template>')

    const options = { cwd: root, encoding: 'utf8' }
    const unused = spawnSync(process.execPath, [cli, 'icon-unused'], options)
    assert.equal(unused.status, 1, unused.stderr)
    assert.match(unused.stdout, /Unused SVGs \(2\)/)
    assert.match(unused.stderr, /apps\/missing.*nuxt\.config\.ts/)
    assert.match(unused.stdout, /apps\/second[\s\S]*No unused icons/)

    const duplicates = spawnSync(process.execPath, [cli], { ...options, input: 'icon-duplicate\n' })
    assert.equal(duplicates.status, 1, duplicates.stderr)
    assert.match(duplicates.stderr, /alpha - \[beta\]/)
    assert.match(duplicates.stderr, /apps\/missing.*nuxt\.config\.ts/)
    assert.match(duplicates.stdout, /apps\/second\s+\[second\] skip: 1 icon\(s\)/)
  } finally {
    rmSync(root, { force: true, recursive: true })
  }
})
