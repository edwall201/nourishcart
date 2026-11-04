import { readFile } from 'node:fs/promises'
import { loadEnvFile } from 'node:process'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { normalizeBarcode } from '../src/lib/barcode'
import type { BarcodeMatch } from '../src/lib/barcodeLookup'

const root = fileURLToPath(new URL('../', import.meta.url))
type Catalog = { schemaVersion: number; items: { query: string; product?: { id: string } }[] }
type Candidates = { schemaVersion: number; complete: boolean; items: {
  query: string; candidates: { upc: string | null; title: string; productId: number }[]
}[] }

export function barcodeRows(report: Candidates, catalog: Catalog) {
  if (report.schemaVersion !== 1 || !report.complete || !Array.isArray(report.items) ||
      catalog.schemaVersion !== 1 || !Array.isArray(catalog.items)) {
    throw new Error('Expected a complete barcode candidate report and schemaVersion 1 catalog.')
  }
  const foods = new Map<string, string>()
  for (const item of catalog.items) {
    if (!item.product?.id) continue
    if (foods.has(item.query)) throw new Error(`Duplicate catalog query: ${item.query}`)
    foods.set(item.query, item.product.id)
  }
  const byBarcode = new Map<string, BarcodeMatch>()
  let invalid = 0
  for (const item of report.items) {
    const productId = foods.get(item.query)
    if (!productId) throw new Error(`No catalog product for ${item.query}; resolve it before uploading.`)
    for (const candidate of item.candidates) {
      const barcode = typeof candidate.upc === 'string' ? normalizeBarcode(candidate.upc) : null
      if (!barcode) { invalid++; continue }
      if (!candidate.title?.trim() || !Number.isSafeInteger(candidate.productId) || candidate.productId <= 0) {
        throw new Error(`Missing package identity for barcode ${barcode}.`)
      }
      const row: BarcodeMatch = {
        barcode, product_id: productId, package_name: candidate.title,
        source_product_id: candidate.productId, source_query: item.query, match_type: 'related_food',
      }
      const previous = byBarcode.get(barcode)
      if (previous && (previous.product_id !== row.product_id || previous.source_product_id !== row.source_product_id)) {
        throw new Error(`Conflicting package or food mappings for barcode ${barcode}; review before uploading.`)
      }
      byBarcode.set(barcode, row)
    }
  }
  return { rows: [...byBarcode.values()], invalid }
}

export async function uploadBarcodes(client: SupabaseClient, rows: BarcodeMatch[]) {
  // Validate every parent before writing; never create or overwrite curated foods.
  const ids = [...new Set(rows.map(row => row.product_id))]
  const { data: foods, error: parentError } = await client.from('products').select('id').in('id', ids)
  if (parentError) throw new Error(`Cannot read catalog foods: ${parentError.message}`)
  const existing = new Set((foods ?? []).map(food => food.id))
  const missing = ids.filter(id => !existing.has(id))
  if (missing.length) throw new Error(`Missing Supabase products: ${missing.join(', ')}. Run scripts/upload-catalog.mjs first.`)

  // A single upsert is atomic and repeatable. Never silently reassign an existing barcode.
  const codes = rows.map(row => row.barcode)
  // Keep URL lengths bounded when checking existing associations.
  for (let offset = 0; offset < codes.length; offset += 100) {
    const { data, error } = await client.from('product_barcodes')
      .select('barcode, product_id, source_product_id').in('barcode', codes.slice(offset, offset + 100))
    if (error) throw new Error(`Cannot read barcodes: ${error.message}. Apply the barcode migration first.`)
    for (const previous of data ?? []) {
      const next = rows.find(row => row.barcode === previous.barcode)!
      if (previous.product_id !== next.product_id || previous.source_product_id !== next.source_product_id) {
        throw new Error(`Existing mapping conflicts for ${previous.barcode}; review before changing it.`)
      }
    }
  }
  const { error } = await client.from('product_barcodes').upsert(rows, { onConflict: 'barcode', ignoreDuplicates: true })
  if (error) throw new Error(`Barcode upload failed: ${error.message}`)
  const { count, error: verifyError } = await client.from('product_barcodes')
    .select('barcode', { count: 'exact', head: true })
  if (verifyError) throw new Error(`Upload completed, but verification failed: ${verifyError.message}`)
  return count
}

export async function main(args = process.argv.slice(2)) {
  const { values } = parseArgs({ args, options: {
    input: { type: 'string', default: 'catalog/barcode-candidates.json' },
    catalog: { type: 'string', default: 'catalog/imported-products.json' },
    'dry-run': { type: 'boolean', default: false },
  } })
  const [report, catalog] = await Promise.all([
    readFile(resolve(root, values.input), 'utf8'), readFile(resolve(root, values.catalog), 'utf8'),
  ])
  const { rows, invalid } = barcodeRows(JSON.parse(report), JSON.parse(catalog))
  if (!rows.length) throw new Error('No valid barcodes to upload.')
  console.log(`${rows.length} unique barcodes linked to ${new Set(rows.map(row => row.product_id)).size} catalog foods; ${invalid} invalid codes skipped.`)
  if (values['dry-run']) {
    console.table(rows.slice(0, 10).map(({ barcode, product_id, package_name }) => ({ barcode, product_id, package_name })))
    console.log('Dry run: no network requests or database writes.')
    return
  }
  try { loadEnvFile(resolve(root, '.env.local')) } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw new Error('Cannot load .env.local.')
  }
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !key) throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.')
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const count = await uploadBarcodes(client, rows)
  console.log(`Upload verified. Supabase contains ${count} barcode mappings. Existing mappings were preserved.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(`Upload failed: ${error.message}`); process.exitCode = 1 })
}
