import { loadPackageNutrition } from './packageNutrition'
import importedCatalog from '../../catalog/imported-products.json'
import type { Product, DietaryPreference } from '../types'
import { readRows } from './catalogRest'
import type { BarcodeProduct } from './productComparison'

type ProductRow = {
  id: string
  name: string
  category: string
  price: number | string
  image_url: string | null
  diet: string[] | null
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function toProduct(row: ProductRow): Product | null {
  const record = importedCatalog.items.find((item) => item.product?.id === row.id)
  if (!record || record.status !== 'needs-review' || record.product.nutrition?.servingSize !== '100 g') {
    console.warn(`No reviewed nutrition record for ${row.id}; skipping it.`)
    return null
  }
  return {
    ...record.product,
    id: row.id,
    name: capitalize(row.name),
    category: row.category,
    price: Number(row.price),
    imageUrl: row.image_url ?? record.product.imageUrl,
    diet: row.diet ?? [],
    ingredients: [row.name],
    allergenNote: 'Generic single-ingredient food, not a verified package label. Check preparation and allergens before use.',
    source: 'spoonacular',
    priceSource: 'demo',
  } as Product
}

export async function loadCatalog(signal: AbortSignal): Promise<Product[]> {
  return (await readRows<ProductRow>('products', { order: 'name.asc', limit: '1000' }, signal)).map(toProduct).filter((item): item is Product => item !== null)
}

export async function loadProduct(id: string, barcode: string | undefined, signal: AbortSignal): Promise<Product | undefined> {
  const packages = barcode ? await readRows<BarcodeProduct>('product_barcodes', { barcode: `eq.${barcode}`, limit: '1' }, signal) : []
  if (barcode && !packages[0]) return undefined
  const rows = await readRows<ProductRow>('products', { id: `eq.${packages[0]?.product_id ?? id}`, limit: '1' }, signal)
  if (!rows[0]) return undefined
  const product = toProduct(rows[0])
  if (!product) return undefined
  if (!packages[0]) return product
  const facts = await loadPackageNutrition([{ name: packages[0].package_name, barcode: packages[0].barcode }], signal)
  const packageData = facts.get(packages[0].barcode)
  const packagePrice = packageData?.price ?? null
  const packageNutrition = packageData?.nutrition ?? { servingSize: 'Unknown', proteinG: null, carbsG: null, sugarsG: null }
  // A package is distinct from its related ingredient, with its own unknown facts.
  return { ...product, id: `barcode-${barcode}`, name: packages[0].package_name, upc: barcode,
    catalogId: packages[0].product_id, price: packagePrice ?? 0, priceAvailable: packagePrice !== null && packagePrice > 0, diet: (rows[0].diet ?? []) as DietaryPreference[], imageUrl: undefined,
    nutrition: packageNutrition,
    ingredients: null, allergenNote: 'Package details are unverified. Check the package label.',
    source: undefined, priceSource: undefined }
}
