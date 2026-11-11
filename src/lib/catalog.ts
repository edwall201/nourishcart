import { getProduct } from '../data/products'
import type { Product } from '../types'
import { readRows, type BarcodeProduct } from './productComparison'

type CatalogRow = { id: string; name: string; category: string; price: number | null; diet: Product['diet'] | null; image_url: string | null }

function normalize(row: CatalogRow): Product {
  return {
    id: row.id, name: row.name, category: row.category, price: row.price ?? 0,
    priceAvailable: row.price != null, imageUrl: row.image_url ?? undefined, diet: row.diet ?? [],
    nutrition: { servingSize: 'Unknown', proteinG: null, carbsG: null, sugarsG: null }, ingredients: null,
  }
}

export async function loadCatalog(signal: AbortSignal): Promise<Product[]> {
  return (await readRows<CatalogRow>('products', { order: 'name.asc', limit: '1000' }, signal)).map(normalize)
}

export async function loadProduct(id: string, barcode: string | undefined, signal: AbortSignal): Promise<Product | undefined> {
  if (!barcode) {
    const local = getProduct(id)
    if (local) return local
  }
  const packages = barcode ? await readRows<BarcodeProduct>('product_barcodes', { barcode: `eq.${barcode}`, limit: '1' }, signal) : []
  if (barcode && !packages[0]) return undefined
  const rows = await readRows<CatalogRow>('products', { id: `eq.${packages[0]?.product_id ?? id}`, limit: '1' }, signal)
  if (!rows[0]) return undefined
  const product = normalize(rows[0])
  if (!packages[0]) return product
  // A package is distinct from its related ingredient, with its own unknown facts.
  return { ...product, id: `barcode-${barcode}`, name: packages[0].package_name, upc: barcode,
    catalogId: packages[0].product_id, price: 0, priceAvailable: false, diet: [], imageUrl: undefined }
}
