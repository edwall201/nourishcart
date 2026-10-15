import type { DietaryProfile } from '../types'

// Stand-in for the saved dietary profile (Figma 02 values) until onboarding persists one.
export const demoProfile: DietaryProfile = {
  preference: 'vegan',
  avoidIngredients: [],
  minProteinG: 12,
  maxCarbsG: 10,
}
