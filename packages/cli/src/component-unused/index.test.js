import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../../index.mjs', import.meta.url))

test('scans TypeScript generics and configured Nuxt component prefixes', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'brick-component-unused-'))
  const put = (name, content) => {
    const file = path.join(root, name)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, content)
  }

  try {
    put('cli.config.ts', "export default { componentUnused: { root: './project', app: './project' } }")
    put(
      'project/nuxt.config.ts',
      "export default defineNuxtConfig({ components: [{ path: '~/components', prefix: 'Brand' }] })",
    )
    put('project/components/Card/index.vue', '<template><div>Card</div></template>')
    put('project/components/Widget/index.client.vue', '<template><div>Widget</div></template>')
    put('project/pages/index.vue', '<template><BrandCard /><BrandWidget /></template>')
    put(
      'project/utils/checkup.ts',
      'export const isPresent = <T>(value: T): value is NonNullable<T> => value != null',
    )

    const options = {
      cwd: path.join(root, 'project/pages'),
      encoding: 'utf8',
      input: 'component-unused\n',
    }
    const output = execFileSync(process.execPath, [cli], options)
    assert.match(output, /2 components/)
    assert.match(output, /2 used/)
    assert.match(output, /0 unused/)

    put('cli.config.ts', "export default { componentUnused: { app: './does-not-exist' } }")
    put('settings/alternate.ts', "export default { componentUnused: { root: '../project', app: '../project' } }")
    const overridden = execFileSync(
      process.execPath,
      [cli, 'component-unused', '--config=../../settings/alternate.ts'],
      { cwd: options.cwd, encoding: 'utf8' },
    )
    assert.match(overridden, /2 used/)
  } finally {
    rmSync(root, { force: true, recursive: true })
  }
})
