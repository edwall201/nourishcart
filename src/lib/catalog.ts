import { nutrients } from '../data/nutrients'
import type { Nutrition, Product } from '../types'
import { readRows } from './supabaseRows'

export type CatalogRow = {
  id: string; name: string; category: string; price: number | string | null
  diet: Product['diet'] | null; image_url: string | null
  brand_name?: string | null
  barcode?: string | null; parent_product_id?: string | null
  serving_size?: string | null; nutrients?: Record<string, unknown> | null
  nutrition_source?: string | null
}

export function normalizeProduct(row: CatalogRow): Product {
  const nutrition: Nutrition = { servingSize: 'Unknown', proteinG: null, carbsG: null, sugarsG: null }
  if (row.nutrition_source && row.nutrition_source !== 'unavailable' && row.serving_size?.trim() && row.serving_size !== 'Unknown') {
    nutrition.servingSize = row.serving_size
    for (const { id } of nutrients) {
      const value = row.nutrients?.[id]
      nutrition[id] = typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
    }
  }
  const price = row.price != null && row.price !== '' ? Number(row.price) : NaN
  return {
    id: row.id, name: row.brand_name?.trim() ? `${row.brand_name.trim()} ${row.name}` : row.name, category: row.category,
    price: Number.isFinite(price) && price >= 0 ? price : 0,
    priceAvailable: Number.isFinite(price) && price >= 0,
    imageUrl: row.image_url ?? undefined, diet: row.diet ?? [], nutrition, ingredients: row.barcode ? null : [row.name],
    upc: row.barcode ?? undefined, catalogId: row.parent_product_id ?? undefined,
  }
}

export async function loadCatalog(signal: AbortSignal): Promise<Product[]> {
  return (await readRows<CatalogRow>('products', { order: 'name.asc', limit: '1000' }, signal)).map(normalizeProduct)
}

export async function loadProduct(id: string, barcode: string | undefined, signal: AbortSignal): Promise<Product | undefined> {
  const rows = await readRows<CatalogRow>('products', barcode
    ? { barcode: `eq.${barcode}`, limit: '1' }
    : { id: `eq.${id}`, limit: '1' }, signal)
  if (rows[0]) return normalizeProduct(rows[0])
  return undefined
}
