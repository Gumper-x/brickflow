import assert from 'node:assert/strict'
import test from 'node:test'

import { translateBatch } from './ai.js'

const productContext = 'Embroidery kits storefront'

function response(value) {
  return JSON.stringify({ de: { 'cart.pay': value } })
}

function translate(text, generateText) {
  return translateBatch([{ key: 'cart.pay', text }], { targetLocales: ['de'] }, { generateText, productContext })
}

test('retries when a translation drops a placeholder and uses the configured product context', async (t) => {
  const warn = t.mock.method(console, 'warn', () => undefined)
  const generate = t.mock.fn(({ systemInstruction }) => {
    assert.match(systemInstruction, /Embroidery kits storefront/)
    assert.doesNotMatch(systemInstruction, /adult.content/i)

    return Promise.resolve(response(warn.mock.callCount() ? '{price} bezahlen' : 'Bezahlen'))
  })

  assert.deepEqual(await translate('Pay {price}', generate), { de: { 'cart.pay': '{price} bezahlen' } })
  assert.equal(generate.mock.callCount(), 2)
  assert.equal(warn.mock.callCount(), 1)
})

test('permits reordering named and indexed placeholders without changing their counts', async () => {
  const value = 'Für {0}: {price} bezahlen ({price})'
  const generate = () => Promise.resolve(response(value))

  assert.deepEqual(await translate('Pay {price} ({price}) for {0}', generate), { de: { 'cart.pay': value } })
})

test('rejects added or missing placeholders after exhausting retries', async (t) => {
  t.mock.method(console, 'warn', () => undefined)
  const generate = t.mock.fn(() => Promise.resolve(response('{price} für {total} bezahlen')))

  await assert.rejects(translate('Pay {price} ({price})', generate), (error) => {
    assert.equal(error.message, 'Translation failed after retries')
    assert.equal(error.cause?.message, 'Brace placeholders changed for de.cart.pay')

    return true
  })
  assert.equal(generate.mock.callCount(), 3)
})
