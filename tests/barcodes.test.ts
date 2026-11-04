/// <reference types="node" />
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { barcodeRows, uploadBarcodes } from '../scripts/upload-barcodes'
import { normalizeBarcode } from '../src/lib/barcode'
import { lookupBarcode } from '../src/lib/barcodeLookup'

const catalog = { schemaVersion: 1, items: [{ query: 'apple', product: { id: 'ingredient-9003' } }] }
const candidate = { upc: '074904201719', title: 'Apple bites', productId: 23883 }
const report = () => ({ schemaVersion: 1, complete: true, items: [{ query: 'apple', candidates: [{ ...candidate }] }] })

test('barcode normalization preserves identity, handles iOS UPCs and rejects invalid check digits', () => {
  assert.equal(normalizeBarcode('074904201719'), '074904201719')
  assert.equal(normalizeBarcode('0074904201719'), '074904201719')
  assert.equal(normalizeBarcode('00074904201719'), '074904201719')
  assert.equal(normalizeBarcode('96385074'), '96385074')
  for (const code of ['074904201718', '74904201719', '', 'abcdefgh', '074904201719junk']) {
    assert.equal(normalizeBarcode(code), null)
  }
})

test('import derives food identity from catalog and recomputes barcode validity', () => {
  const input = report()
  input.items[0].candidates.push({ ...candidate, upc: '074904201718' })
  const { rows, invalid } = barcodeRows(input, catalog)
  assert.equal(invalid, 1)
  assert.deepEqual(rows, [{ barcode: candidate.upc, product_id: 'ingredient-9003',
    package_name: candidate.title, source_product_id: candidate.productId,
    source_query: 'apple', match_type: 'related_food' }])
  assert.equal('nutrition' in rows[0], false)
})

test('equivalent UPC/EAN codes deduplicate; conflicting associations stop the import', () => {
  const input = report()
  input.items[0].candidates.push({ ...candidate, upc: '0074904201719' })
  assert.equal(barcodeRows(input, catalog).rows.length, 1)
  input.items.push({ query: 'pear', candidates: [{ ...candidate }] })
  assert.throws(() => barcodeRows(input, { ...catalog, items: [...catalog.items,
    { query: 'pear', product: { id: 'ingredient-9252' } }] }), /Conflicting/)
})

test('incomplete inputs and missing parent catalog records fail before upload', () => {
  assert.throws(() => barcodeRows({ ...report(), complete: false }, catalog), /complete/)
  assert.throws(() => barcodeRows(report(), { schemaVersion: 1, items: [] }), /No catalog product/)
})

test('saved candidates produce 549 unique associations to 30 actual catalog IDs', async () => {
  const [candidates, foods] = await Promise.all([
    readFile(new URL('../catalog/barcode-candidates.json', import.meta.url), 'utf8'),
    readFile(new URL('../catalog/imported-products.json', import.meta.url), 'utf8'),
  ])
  const { rows, invalid } = barcodeRows(JSON.parse(candidates), JSON.parse(foods))
  assert.equal(rows.length, 549)
  assert.equal(new Set(rows.map(row => row.barcode)).size, 549)
  assert.equal(new Set(rows.map(row => row.product_id)).size, 30)
  assert.equal(invalid, 51)
})

function mockClient(handler: (url: URL, init?: RequestInit) => Response) {
  return createClient('https://example.supabase.co', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input, init) => handler(new URL(String(input)), init) },
  })
}
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { 'Content-Type': 'application/json' },
})

test('camera and manual result lookup query the normalized database key', async () => {
  const row = barcodeRows(report(), catalog).rows[0]
  const client = mockClient(url => {
    assert.equal(url.pathname, '/rest/v1/product_barcodes')
    assert.equal(url.searchParams.get('barcode'), 'eq.074904201719')
    return json([row])
  })
  assert.deepEqual(await lookupBarcode(client, '0074904201719', new AbortController().signal), row)
})

test('unknown database codes return null while database errors reject for retry', async () => {
  const signal = new AbortController().signal
  assert.equal(await lookupBarcode(mockClient(() => json([])), candidate.upc, signal), null)
  await assert.rejects(lookupBarcode(mockClient(() => json({ message: 'unavailable' }, 503)), candidate.upc, signal), /Unable to look up/)
  await assert.rejects(lookupBarcode(mockClient(() => { throw new Error('Must not fetch') }), 'invalid', signal), /valid product barcode/)
})

test('upload checks parents and conflicts, then writes repeatable associations', async () => {
  const rows = barcodeRows(report(), catalog).rows
  let writes = 0
  const client = mockClient((url, init) => {
    if (url.pathname.endsWith('/products')) return json([{ id: 'ingredient-9003' }])
    if (init?.method === 'POST') {
      writes++
      assert.equal(url.searchParams.get('on_conflict'), 'barcode')
      assert.match(String(new Headers(init.headers).get('Prefer')), /resolution=ignore-duplicates/)
      assert.deepEqual(JSON.parse(String(init.body)), rows)
      return new Response(null, { status: 201 })
    }
    if (init?.method === 'HEAD') return new Response(null, { headers: { 'Content-Range': '0-0/1' } })
    return json([])
  })
  assert.equal(await uploadBarcodes(client, rows), 1)
  assert.equal(writes, 1)
})

test('missing parents and conflicting saved barcodes never write', async () => {
  const rows = barcodeRows(report(), catalog).rows
  for (const parentsMissing of [true, false]) {
    const client = mockClient((url, init) => {
      assert.notEqual(init?.method, 'POST')
      if (url.pathname.endsWith('/products')) return json(parentsMissing ? [] : [{ id: 'ingredient-9003' }])
      return json([{ barcode: candidate.upc, product_id: 'another-food', source_product_id: candidate.productId }])
    })
    await assert.rejects(uploadBarcodes(client, rows), parentsMissing ? /Missing Supabase products/ : /Existing mapping conflicts/)
  }
})
