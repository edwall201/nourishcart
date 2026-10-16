import type { DietaryProfile, Product } from '../types'

// Keep each reason tied to known catalog data; missing values are never a pass.
export function profileExplanation(product: Product, profile: DietaryProfile): string[] {
  const reasons: string[] = []
  if (profile.preference !== 'none') {
    reasons.push(product.diet.includes(profile.preference)
      ? `Fits your ${profile.preference} preference.`
      : `Does not meet your ${profile.preference} preference.`)
  }
  if (profile.minProteinG !== null) {
    const protein = product.nutrition.proteinG
    reasons.push(protein === null ? 'Protein is unknown; your minimum cannot be verified.'
      : protein >= profile.minProteinG ? `Meets your protein minimum of ${profile.minProteinG} g.`
        : `Below your protein minimum of ${profile.minProteinG} g.`)
  }
  if (profile.maxCarbsG !== null) {
    const carbs = product.nutrition.carbsG
    reasons.push(carbs === null ? 'Carbohydrates are unknown; your maximum cannot be verified.'
      : carbs <= profile.maxCarbsG ? `Within your carbohydrate maximum of ${profile.maxCarbsG} g.`
        : `Above your carbohydrate maximum of ${profile.maxCarbsG} g.`)
  }
  if (profile.avoidIngredients.length) {
    const ingredients = product.ingredients
    if (ingredients === null) reasons.push('Ingredients are unknown; ingredients to avoid cannot be verified.')
    else {
      const found = profile.avoidIngredients.filter((avoid) => ingredients.some((ingredient) => ingredient.toLowerCase().includes(avoid.toLowerCase())))
      reasons.push(found.length ? `Contains ingredients you avoid: ${found.join(', ')}.` : 'No selected ingredients to avoid appear in the listed ingredients. Check the package label.')
    }
  }
  return reasons.length ? reasons : ['No dietary or nutrition targets selected.']
}
