import assert from 'node:assert/strict'
import test from 'node:test'
import { loadProduct } from '../src/lib/catalog'
import { loadPackageNutrition } from '../src/lib/packageNutrition'
import { loadComparison } from '../src/lib/productComparison'

const row = { id: 'ingredient-9003', name: 'apple', category: 'Fruits', price: 0.49, image_url: null, diet: ['vegan', 'vegetarian'] }
const original = { barcode: '074904201719', product_id: row.id, package_name: 'Apple bites', source_product_id: 23883, source_query: 'apple', match_type: 'related_food' }
const alternative = { ...original, barcode: '185889000836', package_name: 'Apple clusters', source_product_id: 7707 }

test('Shop, details, and comparison load unified package rows with separate nutrition', async (t) => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://catalog.example'
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-public-key'
  const generic = { ...row, serving_size: '100 g', nutrition_source: 'spoonacular-ingredient', nutrients: { proteinG: 0.26 } }
  const packageRow = { ...row, id: `barcode-${original.barcode}`, barcode: original.barcode, parent_product_id: row.id,
    name: original.package_name, serving_size: '30 g', nutrition_source: 'spoonacular', nutrients: { proteinG: 2 }, diet: [] }
  const other = { ...packageRow, id: `barcode-${alternative.barcode}`, barcode: alternative.barcode,
    name: alternative.package_name, nutrition_source: 'unavailable', nutrients: {}, serving_size: 'Unknown' }
  const calls: URL[] = []
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    const url = new URL(input)
    calls.push(url)
    assert(init.signal instanceof AbortSignal)
    assert(url.pathname.endsWith('/products'))
    const data = url.searchParams.has('parent_product_id') ? [packageRow, other, other]
      : url.searchParams.has('barcode') || url.searchParams.get('id') === `eq.${packageRow.id}` ? [packageRow] : [generic]
    return Response.json(data)
  })
  const signal = new AbortController().signal
  assert.equal((await loadProduct(row.id, undefined, signal))?.nutrition.proteinG, 0.26)
  const packaged = await loadProduct(row.id, original.barcode, signal)
  assert.equal(packaged?.name, original.package_name)
  assert.equal(packaged?.nutrition.proteinG, 2)
  assert.equal(packaged?.category, row.category)
  const result = await loadComparison(packageRow.id, undefined, signal)
  assert.equal(result.current.key, original.barcode)
  assert.deepEqual(result.alternatives.map(item => item.key), [alternative.barcode])
  assert.equal(result.alternatives[0].product?.nutrition.proteinG, null)
  assert.equal(result.alternatives[0].product?.nutrition.servingSize, 'Unknown')
  assert(calls.some(url => url.searchParams.get('parent_product_id') === `eq.${row.id}`))
})

test('catalog failures propagate to the retry UI', async (t) => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://catalog.example'
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-public-key'
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }))
  await assert.rejects(loadComparison(row.id, undefined, new AbortController().signal), /Could not load products/)
})


test('unified catalog validates nutrients and retains zero values', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([{ ...row, barcode: original.barcode,
    serving_size: '30 g', nutrition_source: 'spoonacular',
    nutrients: { proteinG: 0, sodiumMg: 25, sugarsG: -1, fatG: '4' } }]))
  const product = await loadProduct(row.id, original.barcode, new AbortController().signal)
  assert.equal(product?.nutrition.proteinG, 0)
  assert.equal(product?.nutrition.sodiumMg, 25)
  assert.equal(product?.nutrition.sugarsG, null)
  assert.equal(product?.nutrition.fatG, null)
})

test('same named packages keep distinct nutrition and quoted names remain intact', async (t) => {
  const name = 'Brand "A", Apple (snack)'
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    const url = new URL(input)
    assert.equal(url.searchParams.get('product_name'), 'in.("Brand \\"A\\", Apple (snack)")')
    return Response.json([{ product_name: name, product_barcode_nutrition: [
      { barcode: original.barcode, serving_size: '30 g', nutrients: { proteinG: 2 } },
      { barcode: alternative.barcode, serving_size: '60 g', nutrients: { proteinG: 4 } },
    ] }])
  })
  const facts = await loadPackageNutrition([
    { name, barcode: original.barcode }, { name, barcode: alternative.barcode },
  ], new AbortController().signal)
  assert.equal(facts.get(original.barcode)?.nutrition.proteinG, 2)
  assert.equal(facts.get(alternative.barcode)?.nutrition.proteinG, 4)
})
