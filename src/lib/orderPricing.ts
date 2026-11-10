import type { CartItem } from '../types'

export const DELIVERY_FEE = 2.99
export const NC_GROCERY_TAX_RATE = 0.02

// Current catalog: qualifying groceries delivered in North Carolina.
// NCDOR food rate: 2%; retailer delivery charges follow the food's rate.
// https://www.ncdor.gov/taxes-forms/sales-and-use-tax/taxable-items/food-non-qualifying-food-and-prepaid-meal-plans
// https://www.ncdor.gov/sutb-2026pdf/open (SUTB 22)
export function calculateOrderPricing(items: CartItem[]) {
  const subtotalCents = items.reduce((sum, { product, quantity }) =>
    sum + Math.round(product.price * 100) * quantity, 0)
  const deliveryCents = items.length > 0 ? Math.round(DELIVERY_FEE * 100) : 0
  const taxCents = Math.round((subtotalCents + deliveryCents) * NC_GROCERY_TAX_RATE)
  return {
    subtotal: subtotalCents / 100,
    deliveryFee: deliveryCents / 100,
    taxRate: NC_GROCERY_TAX_RATE,
    tax: taxCents / 100,
    total: (subtotalCents + deliveryCents + taxCents) / 100,
  }
}
