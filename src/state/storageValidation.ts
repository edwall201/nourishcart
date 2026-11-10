import type { CartItem, DietaryProfile, Order, Product } from '../types'

type RecordValue = Record<string, unknown>
const object = (value: unknown): value is RecordValue => value !== null && typeof value === 'object' && !Array.isArray(value)
const nonnegative = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const limit = (value: unknown) => value === null || nonnegative(value)
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string')
const coordinate = (value: unknown, max: number) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max
const nutrientIds = new Set(['proteinG', 'carbsG', 'sugarsG', 'caloriesKcal', 'fatG', 'saturatedFatG', 'fiberG', 'sodiumMg', 'cholesterolMg', 'potassiumMg', 'calciumMg', 'ironMg'])

export function validProfile(value: unknown): value is DietaryProfile {
  if (!object(value)) return false
  return typeof value.preference === 'string' && ['none', 'vegan', 'vegetarian'].includes(value.preference) &&
    strings(value.avoidIngredients) && limit(value.minProteinG) && limit(value.maxCarbsG) &&
    (value.watchedNutrients === undefined || (strings(value.watchedNutrients) && value.watchedNutrients.every((id) => nutrientIds.has(id)))) &&
    (value.dailyTargets === undefined || (object(value.dailyTargets) && Object.entries(value.dailyTargets).every(([id, amount]) => nutrientIds.has(id) && nonnegative(amount) && amount > 0)))
}

function validProduct(value: unknown): value is Product {
  if (!object(value) || !object(value.nutrition)) return false
  const nutrition = value.nutrition
  return typeof value.id === 'string' && value.id.length > 0 && typeof value.name === 'string' &&
    typeof value.category === 'string' && nonnegative(value.price) && strings(value.diet) &&
    value.diet.every((diet) => ['none', 'vegan', 'vegetarian'].includes(diet)) &&
    (value.ingredients === null || strings(value.ingredients)) &&
    (value.imageUrl === undefined || value.imageUrl === null || typeof value.imageUrl === 'string') &&
    (value.allergenNote === undefined || typeof value.allergenNote === 'string') &&
    typeof nutrition.servingSize === 'string' && ['proteinG', 'carbsG', 'sugarsG'].every((id) => limit(nutrition[id])) &&
    Object.entries(nutrition).every(([id, amount]) => id === 'servingSize' || (nutrientIds.has(id) && limit(amount)))
}

export function validCart(value: unknown): value is CartItem[] {
  return Array.isArray(value) && value.every((item) => object(item) && validProduct(item.product) &&
    Number.isSafeInteger(item.quantity) && typeof item.quantity === 'number' && item.quantity > 0) &&
    new Set(value.map((item) => item.product.id)).size === value.length
}

export function validOrders(value: unknown): value is Order[] {
  return Array.isArray(value) && value.every((order) => object(order) &&
    typeof order.id === 'string' && /^NC-\d+$/.test(order.id) && validCart(order.items) && order.items.length > 0 &&
    typeof order.address === 'string' && typeof order.deliverySlot === 'string' &&
    (order.recipientName === undefined || (typeof order.recipientName === 'string' && order.recipientName.trim().length > 0)) &&
    (order.recipientPhone === undefined || (typeof order.recipientPhone === 'string' && /^\+1[2-9]\d{2}[2-9]\d{6}$/.test(order.recipientPhone))) &&
    ((order.tax === undefined && order.taxRate === undefined) ||
      (nonnegative(order.tax) && nonnegative(order.taxRate) && order.taxRate <= 1)) &&
    (order.instructions === undefined || typeof order.instructions === 'string') &&
    (order.deliveryLocation === undefined || (object(order.deliveryLocation) &&
      coordinate(order.deliveryLocation.latitude, 90) && coordinate(order.deliveryLocation.longitude, 180))) &&
    nonnegative(order.subtotal) && nonnegative(order.deliveryFee) && nonnegative(order.total) &&
    typeof order.placedAt === 'string' && Number.isFinite(Date.parse(order.placedAt))) &&
    new Set(value.map((order) => order.id)).size === value.length
}

export function decodeStored<T>(raw: string | null, validate: (value: unknown) => value is T, fallback: T): T {
  if (raw === null) return fallback
  try {
    const value: unknown = JSON.parse(raw)
    return validate(value) ? value : fallback
  } catch {
    return fallback
  }
}
