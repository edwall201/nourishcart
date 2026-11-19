import { loadProduct } from './catalog'
import { readRows } from './catalogRest'
import { loadPackageNutrition } from './packageNutrition'
import type { Nutrition, Product } from '../types'

export type BarcodeProduct = {
  barcode: string
  product_id: string
  package_name: string
  source_product_id: number | null
  source_query: string
  match_type: string
}

export type ComparisonItem = {
  key: string
  name: string
  productId?: string
  barcode?: string
  sourceQuery?: string
  matchType?: string
  nutrition?: Nutrition
  product?: Product
}

function packageItem(row: BarcodeProduct): ComparisonItem {
  // Ingredient-level prices and nutrition must not be assigned to branded packages.
  return { key: row.barcode, productId: row.product_id, name: row.package_name, barcode: row.barcode, sourceQuery: row.source_query, matchType: row.match_type }
}

export async function loadComparison(id: string, barcode: string | undefined, signal: AbortSignal) {
  const matches = await readRows<BarcodeProduct>('product_barcodes', barcode
    ? { barcode: `eq.${barcode}`, limit: '1' }
    : { product_id: `eq.${id}`, order: 'barcode.asc', limit: '1' }, signal)
  const origin = matches[0]
  let current: ComparisonItem
  if (barcode) {
    if (!origin) throw new Error('This barcode was not found in the product catalog.')
    current = packageItem(origin)
  } else {
    const product = await loadProduct(id, undefined, signal)
    if (!product) throw new Error('This product was not found in the catalog.')
    current = { key: product.id, name: product.name, product }
  }
  const query = origin?.source_query?.trim() || current.name.toLowerCase()
  const rows = await readRows<BarcodeProduct>('product_barcodes', {
    source_query: `eq.${query}`, order: 'package_name.asc,barcode.asc', limit: '100',
  }, signal)
  const seen = new Set<string>()
  const alternatives = rows.filter((row) => {
    if (row.barcode === barcode || seen.has(row.barcode)) return false
    seen.add(row.barcode)
    return true
  }).map(packageItem)
  const items = [current, ...alternatives]
  const facts = await loadPackageNutrition(items.flatMap((item) => item.barcode ? [{ name: item.name, barcode: item.barcode }] : []), signal)
  for (const item of items) if (item.barcode) item.nutrition = facts.get(item.barcode)?.nutrition
  return { current, alternatives, query }
}
