import type { Nutrition } from '../types'

export type NutrientId = Exclude<keyof Nutrition, 'servingSize'>
export const nutrients: { id: NutrientId; label: string; apiName: string; unit: 'g' | 'mg' | 'kcal'; direction: 'goal' | 'limit' }[] = [
  { id: 'caloriesKcal', label: 'Calories', apiName: 'Calories', unit: 'kcal', direction: 'goal' },
  { id: 'proteinG', label: 'Protein', apiName: 'Protein', unit: 'g', direction: 'goal' },
  { id: 'carbsG', label: 'Carbohydrates', apiName: 'Carbohydrates', unit: 'g', direction: 'limit' },
  { id: 'sugarsG', label: 'Total sugars', apiName: 'Sugar', unit: 'g', direction: 'limit' },
  { id: 'fatG', label: 'Total fat', apiName: 'Fat', unit: 'g', direction: 'limit' },
  { id: 'saturatedFatG', label: 'Saturated fat', apiName: 'Saturated Fat', unit: 'g', direction: 'limit' },
  { id: 'fiberG', label: 'Fiber', apiName: 'Fiber', unit: 'g', direction: 'goal' },
  { id: 'sodiumMg', label: 'Sodium', apiName: 'Sodium', unit: 'mg', direction: 'limit' },
  { id: 'cholesterolMg', label: 'Cholesterol', apiName: 'Cholesterol', unit: 'mg', direction: 'limit' },
  { id: 'potassiumMg', label: 'Potassium', apiName: 'Potassium', unit: 'mg', direction: 'goal' },
  { id: 'calciumMg', label: 'Calcium', apiName: 'Calcium', unit: 'mg', direction: 'goal' },
  { id: 'ironMg', label: 'Iron', apiName: 'Iron', unit: 'mg', direction: 'goal' },
]

export const defaultNutrients: NutrientId[] = ['proteinG', 'carbsG', 'sugarsG', 'fatG', 'saturatedFatG', 'fiberG', 'sodiumMg', 'caloriesKcal']

// Display shortcuts only: these do not prescribe targets or certify a diet.
export const nutritionPresets: { label: string; nutrients: NutrientId[] }[] = [
  { label: 'Everyday overview', nutrients: defaultNutrients },
  { label: 'Protein focus', nutrients: ['proteinG', 'caloriesKcal'] },
  { label: 'Carb awareness', nutrients: ['carbsG', 'sugarsG', 'fiberG'] },
  { label: 'Sugar awareness', nutrients: ['sugarsG', 'carbsG'] },
  { label: 'Fat awareness', nutrients: ['fatG', 'saturatedFatG', 'cholesterolMg'] },
  { label: 'Sodium awareness', nutrients: ['sodiumMg'] },
]

export function formatAmount(value: number, unit: string) {
  return `${Number(value.toFixed(2))} ${unit}`
}

export function validDailyTarget(value: string) {
  return value.trim() === '' || (/^\d+(\.\d+)?$/.test(value.trim()) && Number.isFinite(Number(value)) && Number(value) > 0)
}

export function dailyContribution(amount: number | null | undefined, servings: number, target?: number) {
  if (amount == null || !Number.isFinite(amount) || amount < 0 || !Number.isFinite(servings) || servings <= 0 || !target || !Number.isFinite(target) || target <= 0) return null
  return amount * servings / target * 100
}
