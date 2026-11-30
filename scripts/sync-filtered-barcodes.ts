import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { loadEnvFile } from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { parse } from 'csv-parse/sync'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { barcodeRows } from './upload-barcodes'
import type { BarcodeMatch } from '../src/lib/barcodeLookup'

const root = fileURLToPath(new URL('../', import.meta.url))
type Catalog = Parameters<typeof barcodeRows>[1]

export function filteredBarcodeRows(csv: string, catalog: Catalog): BarcodeMatch[] {
  const records = parse(csv, { columns: true, bom: true, skip_empty_lines: true, trim: true }) as Record<string, string>[]
  const groups = new Map<string, { upc: string; title: string; productId: number }[]>()
  for (const record of records) {
    if (!record.ingredient || !record.upc || !record.packaged_product || !/^\d+$/.test(record.product_id ?? '')) {
      throw new Error('CSV row is missing ingredient, package identity, or barcode.')
    }
    const candidates = groups.get(record.ingredient) ?? []
    candidates.push({ upc: record.upc, title: record.packaged_product, productId: Number(record.product_id) })
    groups.set(record.ingredient, candidates)
  }
  const expected = new Set(catalog.items.map(item => item.query))
  if (expected.size !== groups.size || [...expected].some(query => !groups.has(query))) {
    throw new Error('Filtered CSV must include every catalog ingredient exactly five times.')
  }
  for (const [query, candidates] of groups) {
    if (candidates.length !== 5) throw new Error(`${query} must have exactly five barcodes.`)
  }
  const { rows, invalid } = barcodeRows({ schemaVersion: 1, complete: true,
    items: [...groups].map(([query, candidates]) => ({ query, candidates })) }, catalog)
  if (invalid || rows.length !== records.length) throw new Error('Filtered CSV contains invalid or duplicate barcodes.')
  if (new Set(rows.map(row => row.product_id)).size !== groups.size) throw new Error('Ingredients must link to distinct catalog products.')
  return rows
}

async function readAll(client: SupabaseClient) {
  const rows: (BarcodeMatch & { created_at?: string })[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from('product_barcodes').select('*').order('barcode').range(offset, offset + 999)
    if (error) throw new Error(`Cannot read barcodes: ${error.message}`)
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

export async function syncFilteredBarcodes(client: SupabaseClient, rows: BarcodeMatch[]) {
  const ids = [...new Set(rows.map(row => row.product_id))]
  if (!rows.length || new Set(rows.map(row => row.barcode)).size !== rows.length ||
      ids.some(id => rows.filter(row => row.product_id === id).length !== 5)) {
    throw new Error('Sync requires five distinct barcodes per product.')
  }
  const { data: parents, error: parentError } = await client.from('products').select('id').in('id', ids)
  if (parentError) throw new Error(`Cannot read products: ${parentError.message}`)
  if (ids.some(id => !parents?.some(parent => parent.id === id))) throw new Error('Missing parent products; no barcodes changed.')
  const previous = await readAll(client)
  const next = new Map(rows.map(row => [row.barcode, row]))
  for (const row of previous) {
    if (next.has(row.barcode) && next.get(row.barcode)!.product_id !== row.product_id) {
      throw new Error(`Existing ingredient conflicts for ${row.barcode}; no barcodes changed.`)
    }
  }
  const backupDirectory = await mkdtemp(join(tmpdir(), 'nourishcart-barcodes-'))
  const backup = join(backupDirectory, 'product_barcodes.json')
  await writeFile(backup, JSON.stringify(previous, null, 2) + '\n', { mode: 0o600 })
  console.log(`Saved ${previous.length} existing rows to ${backup}`)
  const { error: uploadError } = await client.from('product_barcodes').upsert(rows, { onConflict: 'barcode' })
  if (uploadError) throw new Error(`Upload failed; old rows retained: ${uploadError.message}`)
  // Only prune after every selected mapping has been saved successfully.
  const stale = previous.filter(row => !next.has(row.barcode)).map(row => row.barcode)
  for (let offset = 0; offset < stale.length; offset += 100) {
    const { error } = await client.from('product_barcodes').delete().in('barcode', stale.slice(offset, offset + 100))
    if (error) throw new Error(`Cleanup incomplete; rerun sync. Backup: ${backup}. ${error.message}`)
  }
  const actual = await readAll(client)
  const fields = ['barcode', 'product_id', 'package_name', 'source_product_id', 'source_query', 'match_type'] as const
  if (actual.length !== rows.length || actual.some(row => {
    const expected = next.get(row.barcode)
    return !expected || fields.some(field => row[field] !== expected[field])
  })) throw new Error(`Final database contents differ from CSV. Backup: ${backup}`)
  return { count: actual.length, ingredients: ids.length, removed: stale.length, backup }
}

async function main() {
  const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } })
  const rows = filteredBarcodeRows(await readFile(join(root, 'catalog/barcode-candidates-filtered.csv'), 'utf8'),
    JSON.parse(await readFile(join(root, 'catalog/imported-products.json'), 'utf8')))
  console.log(`Validated ${rows.length} unique barcodes: five per ingredient across ${rows.length / 5} ingredients.`)
  if (values['dry-run']) return
  loadEnvFile(join(root, '.env.local'))
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !key) throw new Error('Supabase URL and secret key are required.')
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  console.log('Sync verified:', await syncFilteredBarcodes(client, rows))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
