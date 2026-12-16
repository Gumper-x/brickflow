import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../../index.mjs', import.meta.url))

test('translate extracts strings, generates context, then writes and reuses translations', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'brick-translate-pipeline-'))
  const source = "<template><p>{{ t('Hello') }}</p></template>"
  const sampleDir = 'apps/demo/pages-translate/index'
  const put = (name, value) => {
    const file = path.join(root, name)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, value)
  }
  const readJson = (name) => JSON.parse(readFileSync(path.join(root, sampleDir, name), 'utf8'))

  try {
    put('apps/demo/pages/index.vue', source)
    put(
      'cli.config.ts',
      "export default { translate: { apiKey: 'fixture', apps: ['apps/*'], locales: ['en', 'ru'], productContext: 'Embroidery kits storefront', provider: 'openrouter' } }",
    )
    put(
      'mock.mjs',
      `import assert from 'node:assert/strict'
import { appendFileSync, readFileSync } from 'node:fs'
globalThis.fetch = async (_url, request) => {
  const { messages } = JSON.parse(request.body)
  const [key] = Object.keys(JSON.parse(readFileSync('${sampleDir}/sample.json', 'utf8')))
  let text
  if (messages[0].content.includes('generating translation context')) {
    appendFileSync('requests.log', 'context\\n')
    assert.match(messages[0].content, /Embroidery kits storefront/)
    assert.doesNotMatch(messages[0].content, /adult.content/i)
    assert.match(messages[1].content, /Hello/)
    text = 'A greeting shown on the page.'
  } else {
    appendFileSync('requests.log', 'translate\\n')
    assert.match(messages[0].content, /Embroidery kits storefront/)
    assert.doesNotMatch(messages[0].content, /adult.content/i)
    assert.match(messages[1].content, /A greeting shown on the page/)
    text = JSON.stringify({ ru: { [key]: 'Привет' } })
  }
  return Response.json({ choices: [{ message: { content: text } }] })
}`,
    )
    const run = (command = 'translate') =>
      spawnSync(process.execPath, ['--import', path.join(root, 'mock.mjs'), cli, command], {
        cwd: root,
        encoding: 'utf8',
      })

    const initial = run()
    assert.equal(initial.status, 0, initial.stderr)
    const [key] = Object.keys(readJson('sample.json'))
    assert.deepEqual(readJson('ai-context.json'), {
      description: 'A greeting shown on the page.',
      sourceSnapshot: source,
    })
    assert.deepEqual(readJson('data.json'), { en: { [key]: 'Hello' }, ru: { [key]: 'Привет' } })
    assert.equal(readFileSync(path.join(root, 'requests.log'), 'utf8'), 'context\ntranslate\n')

    const repeated = run()
    assert.equal(repeated.status, 0, repeated.stderr)
    assert.equal(readFileSync(path.join(root, 'requests.log'), 'utf8'), 'context\ntranslate\n')

    put('apps/demo/broken.ts', 'const invalid =')
    const failed = run()
    assert.equal(failed.status, 1)
    assert.match(failed.stderr, /Could not sync translations for 1 source file/)
    assert.equal(readFileSync(path.join(root, 'requests.log'), 'utf8'), 'context\ntranslate\n')

    rmSync(path.join(root, sampleDir, 'data.json'))
    const dataOnly = run('translate-data')
    assert.equal(dataOnly.status, 0, dataOnly.stderr)
    assert.deepEqual(readJson('data.json').ru, { [key]: 'Привет' })
    assert.equal(readFileSync(path.join(root, 'requests.log'), 'utf8'), 'context\ntranslate\ntranslate\n')
  } finally {
    rmSync(root, { force: true, recursive: true })
  }
})
