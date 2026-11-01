import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { loadEnvFile } from 'node:process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { parse } from 'csv-parse/sync'

const root = fileURLToPath(new URL('../', import.meta.url))
const normalizeName = (name) => name.trim().toLowerCase().replace(/\s+/g, ' ')
const nutrientFields = [
  ['proteinG', 'Protein', 'g'],
  ['carbsG', 'Carbohydrates', 'g'],
  ['sugarsG', 'Sugar', 'g'],
  ['caloriesKcal', 'Calories', 'kcal'],
  ['fatG', 'Fat', 'g'],
  ['saturatedFatG', 'Saturated Fat', 'g'],
  ['fiberG', 'Fiber', 'g'],
  ['sodiumMg', 'Sodium', 'mg'],
  ['cholesterolMg', 'Cholesterol', 'mg'],
  ['potassiumMg', 'Potassium', 'mg'],
  ['calciumMg', 'Calcium', 'mg'],
  ['ironMg', 'Iron', 'mg'],
]

export function readProductNames(csv) {
  const rows = parse(csv, { columns: true, bom: true, skip_empty_lines: true, trim: true })
  if (!rows.length || !Object.hasOwn(rows[0], 'product_name')) {
    throw new Error('CSV must contain a product_name header and at least one food.')
  }
  const names = rows.map((row) => normalizeName(row.product_name))
  if (names.some((name) => !name)) throw new Error('CSV contains an empty product_name.')
  if (new Set(names).size !== names.length) throw new Error('CSV contains duplicate product names.')
  return names
}

export function normalizeNutrition(values = []) {
  return Object.fromEntries(nutrientFields.map(([field, name, unit]) => {
    const entry = values.find((value) => typeof value?.name === 'string' && value.name.toLowerCase() === name.toLowerCase())
    let amount = null
    if (entry && Number.isFinite(entry.amount) && entry.amount >= 0) {
      const sourceUnit = String(entry.unit).toLowerCase()
      if (sourceUnit === unit || (unit === 'kcal' && sourceUnit === 'cal')) amount = entry.amount
      else if (sourceUnit === 'mg' && unit === 'g') amount = entry.amount / 1000
      else if (sourceUnit === 'g' && unit === 'mg') amount = entry.amount * 1000
    }
    return [field, amount]
  }))
}

export async function fetchJson(path, params, { apiKey, fetchImpl = fetch }) {
  const url = new URL(path, 'https://api.spoonacular.com')
  url.search = new URLSearchParams(params).toString()
  let response
  try {
    response = await fetchImpl(url, {
      headers: { 'x-api-key': apiKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    throw new Error('Spoonacular request failed or timed out. Check your connection.')
  }
  if (!response.ok) {
    if (response.status === 402) {
      throw new Error('Spoonacular HTTP 402: quota or plan limit reached. Check your dashboard; after quota resets or access is restored, rerun with --resume. Saved records are preserved.')
    }
    throw new Error(`Spoonacular HTTP ${response.status}. Check credentials, plan access, or quota; response body omitted.`)
  }
  try {
    return await response.json()
  } catch {
    throw new Error('Spoonacular returned invalid JSON.')
  }
}

export async function importFood(query, { apiKey, fetchImpl, overrideId }) {
  let ingredientId = overrideId
  if (ingredientId === undefined) {
    const result = await fetchJson('/food/ingredients/search', {
      query, number: '10', addChildren: 'false',
    }, { apiKey, fetchImpl })
    const candidates = Array.isArray(result.results) ? result.results : []
    const exact = candidates.filter((item) => typeof item?.name === 'string' && normalizeName(item.name) === query)
    if (exact.length !== 1 || !Number.isSafeInteger(exact[0].id) || exact[0].id <= 0) {
      return {
        query,
        status: 'needs-match',
        candidates: candidates.filter((item) => Number.isSafeInteger(item?.id) && typeof item.name === 'string')
          .map(({ id, name }) => ({ id, name })),
      }
    }
    ingredientId = exact[0].id
  }
  const info = await fetchJson(`/food/ingredients/${ingredientId}/information`, {
    amount: '100', unit: 'g',
  }, { apiKey, fetchImpl })
  if (info.id !== ingredientId || typeof info.name !== 'string' || info.amount !== 100 ||
      !['g', 'gram', 'grams'].includes(String(info.unit).toLowerCase()) ||
      !Array.isArray(info.nutrition?.nutrients)) {
    throw new Error('Ingredient response has unexpected identity, quantity, or nutrition; refusing to assume a 100 g basis.')
  }
  const image = typeof info.image === 'string' && /^[a-zA-Z0-9_.-]+$/.test(info.image)
    ? `https://img.spoonacular.com/ingredients_250x250/${info.image}` : null
  return {
    query,
    status: 'needs-review',
    source: { provider: 'spoonacular', ingredientId, matchedName: info.name, matchMethod: overrideId === undefined ? 'exact-name' : 'manual-id' },
    product: {
      id: `ingredient-${ingredientId}`,
      name: query,
      category: 'Uncategorized',
      price: null,
      imageUrl: image,
      diet: [],
      ingredients: null,
      nutrition: { servingSize: '100 g', ...normalizeNutrition(info.nutrition.nutrients) },
    },
  }
}

export function pendingFoods(names, report, overrides = {}) {
  if (report.schemaVersion !== 1 || !Array.isArray(report.items)) throw new Error('Unsupported resume catalog.')
  const seen = new Set()
  for (const item of report.items) {
    if (!item || !names.includes(item.query) || seen.has(item.query) ||
        !['needs-review', 'needs-match'].includes(item.status) ||
        (item.status === 'needs-review' && (!Number.isSafeInteger(item.source?.ingredientId) ||
          !item.product || item.product.nutrition?.servingSize !== '100 g'))) {
      throw new Error('Resume catalog contains invalid, duplicate, or unexpected records. Use the original CSV and inspect the saved file.')
    }
    seen.add(item.query)
  }
  return names.filter((query) => {
    const saved = report.items.find((item) => item.query === query)
    if (!saved) return true
    return overrides[query] !== undefined &&
      (saved.status === 'needs-match' || saved.source.ingredientId !== overrides[query])
  })
}

export async function main(args = process.argv.slice(2)) {
  const { values } = parseArgs({ args, options: {
    input: { type: 'string', default: 'product-list.csv' },
    output: { type: 'string', default: 'catalog/imported-products.json' },
    limit: { type: 'string' },
    matches: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
    force: { type: 'boolean', default: false },
    resume: { type: 'boolean', default: false },
  } })
  const names = readProductNames(await readFile(resolve(root, values.input), 'utf8'))
  const limit = values.limit === undefined ? names.length : Number(values.limit)
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('--limit must be a positive integer.')
  const selected = names.slice(0, limit)
  const overrides = values.matches ? JSON.parse(await readFile(resolve(root, values.matches), 'utf8')) : {}
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides) ||
      Object.entries(overrides).some(([query, id]) => !names.includes(query) || !Number.isSafeInteger(id) || id <= 0)) {
    throw new Error('Matches must be a JSON object mapping CSV food names to positive ingredient IDs.')
  }
  if (values.resume && values.force) throw new Error('--resume and --force cannot be combined.')
  const output = resolve(root, values.output)
  const protectedPaths = ['product-list.csv', '.env.local', '.env.example', 'package.json', values.input, values.matches].filter(Boolean).map((path) => resolve(root, path))
  if (!output.endsWith('.json') || protectedPaths.includes(output) || output.startsWith(resolve(root, 'src') + '/')) {
    throw new Error('Output must be a review JSON file outside src and must not overwrite input/config files.')
  }
  const report = values.resume ? JSON.parse(await readFile(output, 'utf8')) : { schemaVersion: 1, fetchedAt: new Date().toISOString(), requestedCount: selected.length,
    complete: false, notes: 'Review matches, preparation state, categories, diets, licensing and pricing before app integration. All nutrient amounts are for 100 g, not a recommended serving.', items: [] }
  const pending = pendingFoods(selected, report, overrides)
  if (values['dry-run']) {
    console.log(`Dry run: ${pending.length} foods pending; ${selected.length - pending.length} saved records skipped; no API calls or file changes.\n${pending.join('\n')}`)
    return
  }
  try {
    loadEnvFile(resolve(root, '.env.local'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('Cannot load .env.local.')
  }
  const apiKey = process.env.SPOONACULAR_API_KEY?.trim()
  if (!apiKey) throw new Error('Set SPOONACULAR_API_KEY in .env.local or your environment first.')
  report.requestedCount = selected.length
  report.complete = false
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: values.force || values.resume ? 'w' : 'wx' })
  console.log(`Importing ${pending.length} foods; skipping ${selected.length - pending.length} saved records. Up to two requests per food; API quota will be consumed.`)
  for (const query of pending) {
    const item = await importFood(query, { apiKey, overrideId: overrides[query] })
    const existing = report.items.findIndex((saved) => saved.query === query)
    if (existing === -1) report.items.push(item)
    else report.items[existing] = item
    await writeFile(output, JSON.stringify(report, null, 2) + '\n')
    console.log(`${query}: ${item.status}`)
  }
  report.complete = true
  await writeFile(output, JSON.stringify(report, null, 2) + '\n')
  console.log(`Saved review catalog to ${output}. Shop still uses the existing mock catalog.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    const message = error?.code === 'EEXIST' ? 'Output already exists. Use --resume to preserve fetched foods, a different --output, or --force to replace it.'
      : error?.code ? `Local file operation failed (${error.code}). Check paths and permissions.`
        : error.message
    console.error(`Import failed: ${message}`)
    process.exitCode = 1
  })
}