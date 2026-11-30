import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateOrderPricing } from '../src/lib/orderPricing'
import { normalizeRecipientPhone } from '../src/lib/recipient'
import type { CartItem } from '../src/types'

function item(id: string, price: number, quantity = 1): CartItem {
  return { quantity, product: { id, name: id, price, category: 'Fruits', diet: ['vegan'],
    ingredients: [id], nutrition: { servingSize: '100 g', proteinG: null, carbsG: null, sugarsG: null } } }
}

test('NC qualifying groceries and retailer delivery are taxed at 2%', () => {
  assert.deepEqual(calculateOrderPricing([item('apple', 0.49, 2), item('banana', 0.39)]), {
    subtotal: 1.37, deliveryFee: 2.99, taxRate: 0.02, tax: 0.09, total: 4.45,
  })
})

test('quantity changes and removals recalculate the displayed and saved totals', () => {
  assert.equal(calculateOrderPricing([item('apple', 0.49, 2)]).total, 4.05)
  assert.equal(calculateOrderPricing([item('apple', 0.49)]).total, 3.55)
  assert.deepEqual(calculateOrderPricing([]), {
    subtotal: 0, deliveryFee: 0, taxRate: 0.02, tax: 0, total: 0,
  })
})

test('pricing uses cents and rounds tax once on the whole taxable order', () => {
  assert.deepEqual(calculateOrderPricing([item('a', 0.1), item('b', 0.2)]), {
    subtotal: 0.3, deliveryFee: 2.99, taxRate: 0.02, tax: 0.07, total: 3.36,
  })
  assert.equal(calculateOrderPricing([item('a', 0.26)]).tax, 0.07)
  assert.equal(calculateOrderPricing([item('a', 0.25)]).tax, 0.06)
  assert.equal(calculateOrderPricing([item('a', 100)]).total, 105.05)
})

test('US recipient numbers accept common formatting and normalize for storage', () => {
  for (const value of ['9195550123', '(919) 555-0123', '+1 (919) 555-0123', '1-919-555-0123', ' 919.555.0123 ']) {
    assert.equal(normalizeRecipientPhone(value), '+19195550123')
  }
})

test('incomplete, foreign, and malformed recipient numbers do not permit checkout', () => {
  for (const value of ['', '  ', '919555012', '91955501234', '1195550123', '9191550123',
    '+44 20 7946 0123', '919-CALL-NOW', '9195550123 ext 4', '919+5550123']) {
    assert.equal(normalizeRecipientPhone(value), null, value)
  }
})
