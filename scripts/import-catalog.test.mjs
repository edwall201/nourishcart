import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readProductNames, normalizeNutrition, importFood, fetchJson, pendingFoods } from './import-catalog.mjs'

test('CSV supports BOM, quoted names, CRLF and rejects duplicate/empty names', () => {
  assert.deepEqual(readProductNames('\uFEFFproduct_name\r\n"Apple"\r\n"food, fresh"\r\n'), ['apple', 'food, fresh'])
  assert.throws(() => readProductNames('name\napple'))
  assert.throws(() => readProductNames('product_name\napple\nAPPLE'))
  assert.throws(() => readProductNames('product_name\n""'))
})

test('nutrition preserves unknowns and validates values and units', () => {
  const result = normalizeNutrition([
    { name: 'Protein', amount: 5000, unit: 'mg' },
    { name: 'Sodium', amount: 0.1, unit: 'g' },
    { name: 'Calories', amount: 52, unit: 'cal' },
    { name: 'Sugar', amount: -1, unit: 'g' },
    { name: 'Fat', amount: 5, unit: 'oz' },
    { name: 'Fiber', amount: 0, unit: 'g' },
  ])
  assert.equal(result.proteinG, 5)
  assert.equal(result.sodiumMg, 100)
  assert.equal(result.caloriesKcal, 52)
  assert.equal(result.sugarsG, null)
  assert.equal(result.fatG, null)
  assert.equal(result.carbsG, null)
  assert.equal(result.fiberG, 0)
})

const info = { id: 1, name: 'apple', amount: 100, unit: 'g', image: 'apple.jpg', nutrition: { nutrients: [{ name: 'Protein', amount: 0.3, unit: 'g' }] } }
const reply = (body) => ({ ok: true, json: async () => body })

test('resume skips saved foods and only retries reviewed override changes', () => {
  const saved = { query: 'apple', status: 'needs-review', source: { ingredientId: 1 }, product: { nutrition: { servingSize: '100 g' } } }
  const report = { schemaVersion: 1, items: [saved, { query: 'pear', status: 'needs-match' }] }
  assert.deepEqual(pendingFoods(['apple', 'pear', 'lime'], report), ['lime'])
  assert.deepEqual(pendingFoods(['apple', 'pear', 'lime'], report, { apple: 1, pear: 2 }), ['pear', 'lime'])
  assert.deepEqual(pendingFoods(['apple', 'pear', 'lime'], report, { apple: 3 }), ['apple', 'lime'])
  assert.deepEqual(pendingFoods(['apple'], { schemaVersion: 1, items: [saved] }), [])
  assert.throws(() => pendingFoods(['apple'], report), /unexpected records/)
  assert.throws(() => pendingFoods(['apple'], { schemaVersion: 1, items: [saved, saved] }), /duplicate/)
  assert.throws(() => pendingFoods(['apple'], { schemaVersion: 2, items: [] }), /Unsupported/)
})

test('exact match uses header auth and explicit 100 g, without persisting key', async () => {
  const calls = []
  const item = await importFood('apple', { apiKey: 'test-secret', fetchImpl: async (url, options) => {
    calls.push(url)
    assert.equal(options.headers['x-api-key'], 'test-secret')
    assert.equal(url.searchParams.has('apiKey'), false)
    return reply(calls.length === 1 ? { results: [{ id: 1, name: 'apple' }] } : info)
  } })
  assert.equal(calls[1].searchParams.get('amount'), '100')
  assert.equal(calls[1].searchParams.get('unit'), 'g')
  assert.equal(item.product.nutrition.proteinG, 0.3)
  assert.equal(item.product.price, null)
  assert.deepEqual(item.product.diet, [])
  assert.equal(JSON.stringify(item).includes('test-secret'), false)
})

test('nonexact matches require review rather than taking first result', async () => {
  const result = await importFood('apple', { apiKey: 'test', fetchImpl: async () => reply({ results: [{ id: 2, name: 'apple juice' }] }) })
  assert.equal(result.status, 'needs-match')
  assert.equal(result.product, undefined)
})

test('manual ID bypasses search and mismatched serving basis is rejected', async () => {
  const result = await importFood('apples', { apiKey: 'test', overrideId: 1, fetchImpl: async (url) => {
    assert.match(url.pathname, /\/1\/information$/)
    return reply(info)
  } })
  assert.equal(result.source.matchMethod, 'manual-id')
  await assert.rejects(importFood('apple', { apiKey: 'test', overrideId: 1, fetchImpl: async () => reply({ ...info, amount: 1, unit: 'cup' }) }), /refusing/)
})

test('network and HTTP errors do not echo secrets or response bodies', async () => {
  for (const status of [401, 402, 429, 500]) {
    await assert.rejects(fetchJson('/test', {}, { apiKey: 'test', fetchImpl: async () => ({ ok: false, status, json: () => { throw new Error('secret') } }) }), new RegExp(`HTTP ${status}`))
  }
  await assert.rejects(fetchJson('/test', {}, { apiKey: 'test', fetchImpl: async () => { throw new Error('secret') } }), /request failed or timed out/)
})