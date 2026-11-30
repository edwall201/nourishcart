import type { NutrientId } from './data/nutrients'

export type DietaryPreference = 'vegan' | 'vegetarian' | 'none'

// `null` means the value is unknown — never treat it as meeting a restriction.
export type Nutrition = {
  servingSize: string // e.g. "85 g"
  proteinG: number | null
  carbsG: number | null
  sugarsG: number | null
  caloriesKcal?: number | null
  fatG?: number | null
  saturatedFatG?: number | null
  fiberG?: number | null
  sodiumMg?: number | null
  cholesterolMg?: number | null
  potassiumMg?: number | null
  calciumMg?: number | null
  ironMg?: number | null
}

export type Product = {
  imageUrl?: string | null
  source?: 'spoonacular'
  priceSource?: 'demo'
  id: string
  name: string
  category: string
  price: number // demonstration price in USD
  priceAvailable?: boolean
  catalogId?: string
  upc?: string
  diet: DietaryPreference[] // diets this product is known to fit
  nutrition: Nutrition
  ingredients: string[] | null
  allergenNote?: string
}

export type DietaryProfile = {
  preference: DietaryPreference
  avoidIngredients: string[]
  watchedNutrients?: NutrientId[]
  dailyTargets?: Partial<Record<NutrientId, number>>
  // Legacy per-serving filters, separate from daily targets.
  minProteinG: number | null
  maxCarbsG: number | null
}

export type CartItem = {
  product: Product
  quantity: number
}

export type OrderStatus = 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered'

export type Order = {
  id: string // e.g. "NC-1042"
  items: CartItem[]
  address: string
  // Optional so receipts saved before recipient/tax support still load.
  recipientName?: string
  recipientPhone?: string
  deliveryLocation?: { latitude: number; longitude: number }
  deliverySlot: string
  instructions?: string
  subtotal: number
  deliveryFee: number
  tax?: number
  taxRate?: number
  total: number
  placedAt: string // ISO date; status is derived from it (see getOrderStatus)
}
