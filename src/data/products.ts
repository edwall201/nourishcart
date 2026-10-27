import type { Product } from '../types'
import importedCatalog from '../../catalog/imported-products.json'

const reviewedFoods = [
  { name: 'apple', id: 9003, category: 'Fruits', vegan: true, price: 0.49 },
  { name: 'carrot', id: 11124, category: 'Vegetables', vegan: true, price: 0.29 },
  { name: 'chicken breast', id: 5062, category: 'Meat & poultry', vegan: false, price: 1.49 },
  { name: 'salmon', id: 15076, category: 'Seafood', vegan: false, price: 2.49 },
  { name: 'banana', id: 9040, category: 'Fruits', vegan: true, price: 0.39 },
  { name: 'broccoli', id: 11090, category: 'Vegetables', vegan: true, price: 0.79 },
  { name: 'orange', id: 9200, category: 'Fruits', vegan: true, price: 0.59 },
  { name: 'cauliflower', id: 11135, category: 'Vegetables', vegan: true, price: 0.69 },
  { name: 'chicken wings', id: 5100, category: 'Meat & poultry', vegan: false, price: 0.99 },
  { name: 'tilapia', id: 15261, category: 'Seafood', vegan: false, price: 1.29 },
]

export const products: Product[] = reviewedFoods.map((food) => {
  const record = importedCatalog.items.find((item) => item.query === food.name)
  if (!record || record.status !== 'needs-review' || record.source.ingredientId !== food.id ||
      record.source.matchedName !== food.name || record.product.nutrition.servingSize !== '100 g') {
    throw new Error(`Missing or changed reviewed catalog entry: ${food.name}`)
  }
  return {
    ...record.product,
    name: food.name.charAt(0).toUpperCase() + food.name.slice(1),
    category: food.category,
    price: food.price,
    diet: food.vegan ? ['vegan', 'vegetarian'] : [],
    ingredients: [food.name],
    allergenNote: 'Generic single-ingredient food, not a verified package label. Check preparation and allergens before use.',
    source: 'spoonacular',
    priceSource: 'demo',
  }
})

export function getProduct(id: string): Product | undefined {
  return products.find((product) => product.id === id)
}