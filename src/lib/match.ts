import type { DietaryProfile, Product } from '../types'

// A product only matches when every active criterion is known to be met —
// unknown nutrition or ingredients never count as satisfying a restriction.
export function matchesProfile(product: Product, profile: DietaryProfile): boolean {
  if (profile.preference !== 'none' && !product.diet.includes(profile.preference)) return false

  const { proteinG, carbsG } = product.nutrition
  if (profile.minProteinG !== null && (proteinG === null || proteinG < profile.minProteinG)) return false
  if (profile.maxCarbsG !== null && (carbsG === null || carbsG > profile.maxCarbsG)) return false

  if (profile.avoidIngredients.length > 0) {
    if (product.ingredients === null) return false
    const ingredients = product.ingredients.map((i) => i.toLowerCase())
    if (profile.avoidIngredients.some((a) => ingredients.some((i) => i.includes(a.toLowerCase())))) {
      return false
    }
  }
  return true
}

// e.g. "Vegan · Protein ≥ 12 g · Carbs ≤ 10 g"
export function describeProfile(profile: DietaryProfile): string {
  const parts: string[] = []
  if (profile.preference === 'vegan') parts.push('Vegan')
  if (profile.preference === 'vegetarian') parts.push('Vegetarian')
  if (profile.minProteinG !== null) parts.push(`Protein ≥ ${profile.minProteinG} g`)
  if (profile.maxCarbsG !== null) parts.push(`Carbs ≤ ${profile.maxCarbsG} g`)
  return parts.length > 0 ? parts.join(' · ') : 'No filters set'
}
