import { getProduct } from '../data/products'
import type { Product } from '../types'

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
  product?: Product
}

type CatalogRow = { id: string; name: string; category: string; price: number; diet: Product['diet'] }

export async function readRows<T>(table: string, filters: Record<string, string>, signal: AbortSignal): Promise<T[]> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Product search is not configured. Please try again later.')
  const params = new URLSearchParams({ select: '*', ...filters })
  const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${table}?${params}`, {
    headers: { apikey: key }, signal,
  })
  if (!response.ok) throw new Error('Could not load products. Please try again.')
  return response.json()
}

function packageItem(row: BarcodeProduct): ComparisonItem {
  // Ingredient-level prices and nutrition must not be assigned to branded packages.
  return { key: row.barcode, productId: row.product_id, name: row.package_name, barcode: row.barcode, sourceQuery: row.source_query, matchType: row.match_type }
}

export async function loadComparison(id: string, barcode: string | undefined, signal: AbortSignal) {
  const local = getProduct(id)
  const matches = await readRows<BarcodeProduct>('product_barcodes', barcode
    ? { barcode: `eq.${barcode}`, limit: '1' }
    : { product_id: `eq.${id}`, order: 'barcode.asc', limit: '1' }, signal)
  const origin = matches[0]
  let current: ComparisonItem
  if (barcode) {
    if (!origin) throw new Error('This barcode was not found in the product catalog.')
    current = packageItem(origin)
  } else if (local) {
    current = { key: local.id, name: local.name, product: local }
  } else {
    const rows = await readRows<CatalogRow>('products', { id: `eq.${id}`, limit: '1' }, signal)
    const row = rows[0]
    if (!row) throw new Error('This product was not found in the catalog.')
    current = { key: row.id, name: row.name, product: {
      ...row, nutrition: { servingSize: 'Unknown', proteinG: null, carbsG: null, sugarsG: null }, ingredients: null,
    } }
  }
  // Sample IDs (e.g. tofu) are also the catalog's ingredient search keywords.
  const query = origin?.source_query?.trim() || (local ? local.id : current.name)
  const rows = await readRows<BarcodeProduct>('product_barcodes', {
    source_query: `eq.${query}`, order: 'package_name.asc,barcode.asc', limit: '100',
  }, signal)
  const seen = new Set<string>()
  const alternatives = rows.filter((row) => {
    if (row.barcode === barcode || seen.has(row.barcode)) return false
    if (origin && barcode && origin.source_product_id != null && row.source_product_id === origin.source_product_id) return false
    seen.add(row.barcode)
    return true
  }).map(packageItem)
  return { current, alternatives, query }
}
