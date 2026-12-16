import assert from 'node:assert/strict'
import test from 'node:test'

import { createTranslateRuntime } from './runtime-config.js'

const prompt = { contents: 'Translate Open.', systemInstruction: 'Translate UI labels.' }
const productContext = 'An example storefront.'

test('defaults to Google and returns the generated text', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', (url, request) => {
    assert.match(new URL(url).pathname, /\/models\/gemini-3\.5-flash-lite:generateContent$/)
    assert.equal(new Headers(request.headers).get('x-goog-api-key'), 'test-google-key')
    const body = JSON.parse(request.body)
    assert.equal(body.contents[0].parts[0].text, prompt.contents)
    assert.equal(body.systemInstruction.parts[0].text, prompt.systemInstruction)

    return Promise.resolve(Response.json({ candidates: [{ content: { parts: [{ text: 'Открыть' }] } }] }))
  })

  const runtime = createTranslateRuntime({ apiKey: 'test-google-key', productContext })
  assert.equal(await runtime.generateText(prompt), 'Открыть')
  assert.equal(fetchMock.mock.callCount(), 1)
})

test('uses the OpenRouter model and reports provider errors without retrying', async (t) => {
  const apiKey = 'test-openrouter-key'
  const model = 'fixture/overridden-model'
  const fetchMock = t.mock.method(globalThis, 'fetch', (url, request) => {
    assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions')
    assert.equal(new Headers(request.headers).get('authorization'), `Bearer ${apiKey}`)
    assert.deepEqual(JSON.parse(request.body), {
      messages: [
        { content: prompt.systemInstruction, role: 'system' },
        { content: prompt.contents, role: 'user' },
      ],
      model,
    })

    return Promise.resolve(Response.json({ choices: [{ message: { content: 'Открыть' } }] }))
  })

  const runtime = createTranslateRuntime({ apiKey, model, productContext, provider: 'openrouter' })
  assert.equal(await runtime.generateText(prompt), 'Открыть')

  fetchMock.mock.mockImplementation(() =>
    Promise.resolve(Response.json({ error: { message: `Quota exceeded for ${apiKey}` } }, { status: 429 })),
  )
  await assert.rejects(
    runtime.generateText(prompt),
    /OpenRouter request failed \(HTTP 429\): Quota exceeded for \[redacted\]/,
  )
  assert.equal(fetchMock.mock.callCount(), 2)
})
