import { readFile, writeFile } from 'node:fs/promises'
import { loadEnvFile } from 'node:process'
import { readProductNames } from './import-catalog.mjs'

// Review output only: packaged products must not inherit generic ingredient nutrition.
loadEnvFile(new URL('../.env.local', import.meta.url))
const apiKey = process.env.SPOONACULAR_API_KEY?.trim()
if (!apiKey) throw new Error('Set SPOONACULAR_API_KEY in .env.local.')
const names = readProductNames(await readFile(new URL('../product-list.csv', import.meta.url), 'utf8'))
const output = new URL('../catalog/barcode-candidates.json', import.meta.url)
let report = { schemaVersion: 1, provider: 'spoonacular', endpoint: '/food/ingredients/map', requestedCount: names.length,
  complete: false, notes: 'Packaged-product candidates, not verified matches to the generic ingredient catalog. Check product name, preparation and package before using. Barcode validation checks format and check digit only.', items: [] }
try { report = JSON.parse(await readFile(output, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
if (report.schemaVersion !== 1 || !Array.isArray(report.items) || report.items.some(item => !names.includes(item.query))) {
  throw new Error('Existing report does not match this input.')
}

function validBarcode(code) {
  if (typeof code !== 'string' || !/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(code)) return false
  let sum = 0
  for (let i = code.length - 2, weight = 3; i >= 0; i--, weight = weight === 3 ? 1 : 3) sum += Number(code[i]) * weight
  return (10 - sum % 10) % 10 === Number(code.at(-1))
}
const limit = process.argv.includes('--preview') ? 1 : names.length
for (const query of names.slice(0, limit)) {
  if (report.items.some(item => item.query === query)) continue
  let response
  try {
    response = await fetch('https://api.spoonacular.com/food/ingredients/map', {
      method: 'POST', headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ingredients: [query], servings: 1 }), signal: AbortSignal.timeout(30_000),
    })
  } catch { throw new Error('Spoonacular request failed or timed out. Saved results can be resumed.') }
  if (!response.ok) throw new Error(`Spoonacular HTTP ${response.status}. Stopped; check credentials, quota or plan access. Saved results can be resumed.`)
  const results = await response.json()
  if (!Array.isArray(results) || results.length !== 1 || !Array.isArray(results[0].products)) throw new Error('Unexpected mapping response; stopped without guessing matches.')
  const candidates = results[0].products.map(product => ({
    productId: product.id, title: product.title,
    upc: typeof product.upc === 'string' ? product.upc : null,
    barcodeValid: validBarcode(product.upc),
  }))
  report.items.push({ query, fetchedAt: new Date().toISOString(), status: candidates.some(p => p.barcodeValid) ? 'needs-review' : 'no-valid-barcode', candidates })
  report.complete = names.every(name => report.items.some(item => item.query === name))
  await writeFile(output, JSON.stringify(report, null, 2) + '\n')
  console.log(`${query}: ${candidates.filter(p => p.barcodeValid).length} valid barcode candidates (${candidates.length} returned)`)
}

const escape = value => '"' + String(value ?? '').replaceAll('"', '""') + '"'
const rows = [['ingredient', 'status', 'product_id', 'packaged_product', 'upc', 'barcode_valid']]
for (const item of report.items) {
  if (!item.candidates.length) rows.push([item.query, item.status, '', '', '', ''])
  for (const product of item.candidates) rows.push([item.query, item.status, product.productId, product.title, product.upc, product.barcodeValid])
}
await writeFile(new URL('../catalog/barcode-candidates.csv', import.meta.url), rows.map(row => row.map(escape).join(',')).join('\n') + '\n')
console.log(`Saved ${report.items.length}/${names.length} foods to catalog/barcode-candidates.json and .csv.`)
