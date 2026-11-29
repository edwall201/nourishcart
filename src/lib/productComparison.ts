import { loadProduct, normalizeProduct, type CatalogRow } from './catalog'
import { readRows } from './supabaseRows'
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

function comparisonItem(product: Product): ComparisonItem {
  return { key: product.upc ?? product.id, name: product.name, productId: product.id,
    barcode: product.upc, product }
}

export async function loadComparison(id: string, barcode: string | undefined, signal: AbortSignal) {
  const product = await loadProduct(id, barcode, signal)
  if (!product) throw new Error('This product was not found in the catalog.')
  const groupId = product.catalogId ?? product.id
  // Shop, details, and comparison share the same package rows and nutrition.
  const rows = await readRows<CatalogRow>('products', {
    parent_product_id: `eq.${groupId}`, order: 'name.asc,barcode.asc', limit: '100',
  }, signal)
  const seen = new Set<string>([product.id])
  const alternatives = rows.filter((row) => {
    if (seen.has(row.id)) return false
    seen.add(row.id)
    return true
  }).map(normalizeProduct).map(comparisonItem)
  return { current: comparisonItem(product), alternatives, query: groupId }
}
