import type { Nutrition } from '../types'
import { nutrients } from '../data/nutrients'
import { readRows } from './catalogRest'

export type PackageNutritionRow = {
  barcode: string
  serving_size: string
  price: number | null
  nutrients: Partial<Omit<Nutrition, 'servingSize'>>
  source: string
  source_url: string | null
}

export function packageNutrition(row: PackageNutritionRow): Nutrition {
  const result: Nutrition = { servingSize: row.serving_size, proteinG: null, carbsG: null, sugarsG: null }
  for (const { id } of nutrients) {
    const value = row.nutrients?.[id]
    result[id] = typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
  }
  return result
}

type NamedNutritionRow = {
  product_name: string
  product_barcode_nutrition: PackageNutritionRow[]
}

export async function loadPackageNutrition(packages: { name: string; barcode: string }[], signal: AbortSignal) {
  const names = [...new Set(packages.map((item) => item.name))]
  if (!names.length) return new Map<string, { nutrition: Nutrition; price: number | null }>()
  // PostgREST quoted strings preserve commas, parentheses, quotes and backslashes in names.
  const quoted = names.map((name) => '"' + name.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"')
  const rows = await readRows<NamedNutritionRow>('product_nutrition', {
    select: 'product_name,product_barcode_nutrition(*)',
    product_name: `in.(${quoted.join(',')})`, limit: String(names.length),
  }, signal, true)
  const requested = new Map(packages.map((item) => [item.barcode, item.name]))
  return new Map(rows.flatMap((row) => row.product_barcode_nutrition
    .filter((variant) => requested.get(variant.barcode) === row.product_name)
    .map((variant) => [variant.barcode, { nutrition: packageNutrition(variant), price: variant.price }] as const)))
}
