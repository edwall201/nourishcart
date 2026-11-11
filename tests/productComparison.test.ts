import assert from 'node:assert/strict'
import test from 'node:test'
import { loadProduct } from '../src/lib/catalog'
import { loadComparison } from '../src/lib/productComparison'

const row = { id: 'ingredient-9003', name: 'apple', category: 'Fruits', price: 0.49, image_url: null, diet: ['vegan', 'vegetarian'] }
const original = { barcode: '074904201719', product_id: row.id, package_name: 'Apple bites', source_product_id: 23883, source_query: 'apple', match_type: 'related_food' }
const alternative = { ...original, barcode: '185889000836', package_name: 'Apple clusters', source_product_id: 7707 }

test('catalog details retain imported nutrition; packages keep separate unknown facts; comparison uses source query', async (t) => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://catalog.example'
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-public-key'
  const calls: URL[] = []
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    const url = new URL(input)
    calls.push(url)
    assert(init.signal instanceof AbortSignal)
    const data = url.pathname.endsWith('/products') ? [row]
      : url.searchParams.has('source_query') ? [original, alternative, alternative]
      : [original]
    return new Response(JSON.stringify(data))
  })
  const signal = new AbortController().signal
  const food = await loadProduct(row.id, undefined, signal)
  assert.equal(food?.nutrition.servingSize, '100 g')
  assert.notEqual(food?.nutrition.proteinG, null)
  assert.equal(food?.source, 'spoonacular')
  const packaged = await loadProduct(row.id, original.barcode, signal)
  assert.equal(packaged?.name, original.package_name)
  assert.equal(packaged?.nutrition.proteinG, null)
  assert.equal(packaged?.nutrition.servingSize, 'Unknown')
  assert.equal(packaged?.priceAvailable, false)
  assert.equal(packaged?.ingredients, null)
  assert.equal(packaged?.source, undefined)
  const result = await loadComparison(row.id, original.barcode, signal)
  assert.equal(result.current.key, original.barcode)
  assert.deepEqual(result.alternatives.map(item => item.key), [alternative.barcode])
  assert(calls.some(url => url.searchParams.get('source_query') === 'eq.apple'))
  const generic = await loadComparison(row.id, undefined, signal)
  assert.equal(generic.current.product?.nutrition.servingSize, '100 g')
})

test('catalog failures propagate to the retry UI', async (t) => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://catalog.example'
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-public-key'
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }))
  await assert.rejects(loadComparison(row.id, undefined, new AbortController().signal), /Could not load products/)
})
