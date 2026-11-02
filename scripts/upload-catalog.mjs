// Uploads reviewed foods from the import-catalog review JSON into the Supabase `products` table.
// Usage:
//   node scripts/upload-catalog.mjs --dry-run      # show what would be uploaded, no writes
//   node scripts/upload-catalog.mjs                # upsert into Supabase
//   node scripts/upload-catalog.mjs --input catalog/other.json
//
// Needs in .env.local: EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (server-side only).
// Only app-owned fields are uploaded (id, name, category, price, image, diet).
// Spoonacular nutrition data is intentionally NOT uploaded; see spoonacular.com/food-api/terms.

import { readFile } from 'node:fs/promises'
import { loadEnvFile } from 'node:process'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { createClient } from '@supabase/supabase-js'

const root = fileURLToPath(new URL('../', import.meta.url))

// Stable mock price ($1.00–$9.99) derived from the Spoonacular id,
// so re-running the upload doesn't reshuffle prices.
export function mockPrice(spoonacularId) {
  return Number((1 + (spoonacularId % 900) / 100).toFixed(2))
}

export function toRows(report) {
  if (report?.schemaVersion !== 1 || !Array.isArray(report.items)) {
    throw new Error('Unsupported catalog file. Run scripts/import-catalog.mjs first.')
  }
  const ready = report.items.filter((item) =>
    item?.status === 'needs-review' &&
    item.product &&
    Number.isSafeInteger(item.source?.ingredientId))

  return {
    skipped: report.items.length - ready.length,
    rows: ready.map(({ source, product }) => ({
      id: product.id,
      spoonacular_id: source.ingredientId,
      name: product.name,
      category: product.category || 'Uncategorized',
      price: Number.isFinite(product.price) && product.price >= 0
        ? product.price
        : mockPrice(source.ingredientId),
      image_url: product.imageUrl ?? null,
      diet: Array.isArray(product.diet) ? product.diet : [],
    })),
  }
}

export async function main(args = process.argv.slice(2)) {
  const { values } = parseArgs({ args, options: {
    input: { type: 'string', default: 'catalog/imported-products.json' },
    'dry-run': { type: 'boolean', default: false },
  } })

  const report = JSON.parse(await readFile(resolve(root, values.input), 'utf8'))
  const { rows, skipped } = toRows(report)

  if (!rows.length) throw new Error('No reviewed foods to upload. Resolve needs-match items first.')

  if (values['dry-run']) {
    console.table(rows.map(({ id, name, category, price }) => ({ id, name, category, price })))
    console.log(`Dry run: ${rows.length} foods would be uploaded; ${skipped} skipped (needs-match). No changes made.`)
    return
  }

  try {
    loadEnvFile(resolve(root, '.env.local'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('Cannot load .env.local.')
  }
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim()
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !secretKey) {
    throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.')
  }

  const supabase = createClient(url, secretKey, { auth: { persistSession: false } })
  const { error } = await supabase.from('products').upsert(rows, { onConflict: 'id', ignoreDuplicates: true })
  if (error) throw new Error(`Supabase upsert failed: ${error.message}`)

  console.log(`Uploaded ${rows.length} foods to Supabase; ${skipped} skipped (needs-match).`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    const message = error?.code === 'ENOENT'
      ? 'Catalog file not found. Run scripts/import-catalog.mjs first or pass --input.'
      : error.message
    console.error(`Upload failed: ${message}`)
    process.exitCode = 1
  })
}