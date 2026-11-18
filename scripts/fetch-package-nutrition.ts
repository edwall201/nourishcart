import { readFile, writeFile } from 'node:fs/promises'
import { loadEnvFile } from 'node:process'
import { parse } from 'csv-parse/sync'
import { normalizeSpoonacularNutrition } from '../src/lib/spoonacularNutrition'

// Produces a CSV for the Supabase Table Editor; never writes to Supabase directly.
async function main() {
  loadEnvFile('.env')
  const key = process.env.SPOONACULAR_API_KEY
  if (!key) throw new Error('Missing SPOONACULAR_API_KEY')
  const packages = parse(await readFile('catalog/barcode-candidates-filtered.csv', 'utf8'), { columns: true }) as { upc: string; product_id: string; packaged_product: string }[]
  const cachePath = 'catalog/package-nutrition.json'
  let cache: Record<string, unknown> = {}
  try { cache = JSON.parse(await readFile(cachePath, 'utf8')) } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error }
  const limitFlag = process.argv.find((arg) => arg.startsWith('--limit='))
  const limit = limitFlag ? Number(limitFlag.slice('--limit='.length)) : 50
  if (!Number.isInteger(limit) || limit < 0 || limit > 50) throw new Error('--limit must be an integer from 0 to 50')
  let requested = 0
  const output: Record<string, unknown>[] = []
  let failure: string | undefined
  for (const item of packages) {
    try {
      if (!cache[item.upc]) {
        if (process.argv.includes('--cached-only') || requested >= limit) continue
        requested++
        const response = await fetch(`https://api.spoonacular.com/food/products/${item.product_id}`, {
          headers: { 'x-api-key': key }, signal: AbortSignal.timeout(20000),
        })
        if (!response.ok) throw new Error(`Spoonacular HTTP ${response.status}; stopped without guessing facts.`)
        cache[item.upc] = await response.json()
        await writeFile(cachePath, JSON.stringify(cache, null, 2) + '\n')
      }
      const data = cache[item.upc] as { upc?: string; servings?: { raw?: string; size?: number; unit?: string }; nutrition?: { nutrients?: Parameters<typeof normalizeSpoonacularNutrition>[1] } }
      const serving = data.servings?.raw?.trim() || (data.servings?.size && data.servings.size > 0 && data.servings.unit?.trim() ? `${Number(data.servings.size.toFixed(2))} ${data.servings.unit}` : undefined)
      if (data.upc !== item.upc || !serving || !Array.isArray(data.nutrition?.nutrients)) {
        console.log(`Skipped ${item.upc}: package identity or serving nutrition missing`)
        continue
      }
      const { servingSize, ...nutrients } = normalizeSpoonacularNutrition(serving, data.nutrition.nutrients)
      output.push({ product_name: item.packaged_product, barcode: item.upc, serving_size: servingSize, nutrients: JSON.stringify(nutrients), source: 'spoonacular', source_url: `https://api.spoonacular.com/food/products/${item.product_id}` })
      console.log(`${output.length}/${packages.length}: ${item.upc}`)
    } catch (error) { failure = error instanceof Error ? error.message : 'Fetch failed'; break }
  }
  const fields = ['product_name', 'barcode', 'serving_size', 'nutrients', 'source', 'source_url']
  const quote = (value: unknown) => '"' + String(value ?? '').replaceAll('"', '""') + '"'
  await writeFile('catalog/package-nutrition.csv', [fields, ...output.map(row => fields.map(field => row[field]))].map(row => row.map(quote).join(',')).join('\n') + '\n')
  console.log(`Requested ${requested} new packages (limit ${limit}).`)
  console.log(`Exported ${output.length} verified package records to catalog/package-nutrition.csv`)
  if (failure) throw new Error(failure)

}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
