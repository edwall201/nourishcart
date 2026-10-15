import type { Product } from '../types'

// Sample catalog matching the Figma mockups. Replace with Spoonacular data later.
export const products: Product[] = [
  {
    id: 'tofu',
    name: 'Organic firm tofu',
    category: 'Plant proteins',
    price: 3.49,
    upc: '012345678905',
    diet: ['vegan', 'vegetarian'],
    nutrition: { servingSize: '85 g', proteinG: 14, carbsG: 3, sugarsG: 0 },
    ingredients: ['soybeans', 'water', 'calcium sulfate'],
    allergenNote: 'Contains soy. Check the package label.',
  },
  {
    id: 'seitan',
    name: 'Original seitan',
    category: 'Plant proteins',
    price: 4.99,
    diet: ['vegan', 'vegetarian'],
    nutrition: { servingSize: '85 g', proteinG: 18, carbsG: 7, sugarsG: null },
    ingredients: null,
    allergenNote: 'Contains wheat gluten. Check the package label.',
  },
]

export function getProduct(id: string): Product | undefined {
  return products.find((p) => p.id === id)
}
