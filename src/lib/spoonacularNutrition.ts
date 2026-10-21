import { nutrients } from '../data/nutrients'
import type { Nutrition } from '../types'

type ApiNutrient = { name: string; amount: number; unit: string }

// Get Product Information returns per-serving nutrition. The caller supplies the
// serving label from product.servings; never infer per-100g from missing metadata.
export function normalizeSpoonacularNutrition(servingSize: string, values: ApiNutrient[]): Nutrition {
  const result: Nutrition = { servingSize, proteinG: null, carbsG: null, sugarsG: null }
  for (const nutrient of nutrients) {
    const value = values.find((entry) => entry.name.toLowerCase() === nutrient.apiName.toLowerCase())
    let amount: number | null = null
    if (value && Number.isFinite(value.amount) && value.amount >= 0) {
      const unit = value.unit.toLowerCase()
      if (unit === nutrient.unit || (nutrient.unit === 'kcal' && unit === 'cal')) amount = value.amount
      else if (unit === 'g' && nutrient.unit === 'mg') amount = value.amount * 1000
      else if (unit === 'mg' && nutrient.unit === 'g') amount = value.amount / 1000
    }
    result[nutrient.id] = amount
  }
  return result
}
