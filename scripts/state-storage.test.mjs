import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import ts from 'typescript'

const source = await readFile(new URL('../src/state/storageValidation.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } })
const { decodeStored, validProfile, validCart, validOrders } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)

const profile = { preference: 'vegan', avoidIngredients: ['milk'], minProteinG: 10, maxCarbsG: null,
  watchedNutrients: ['proteinG', 'sodiumMg'], dailyTargets: { proteinG: 60 } }
const product = { id: 'ingredient-9003', name: 'Apple', category: 'Fruits', price: 0.49,
  diet: ['vegan', 'vegetarian'], ingredients: ['apple'], nutrition: { servingSize: '100 g', proteinG: 0.26, carbsG: 13.8, sugarsG: null } }
const cart = [{ product, quantity: 2 }]
const order = { id: 'NC-1042', items: cart, address: 'Demo address', deliverySlot: 'Demo slot',
  subtotal: 0.98, deliveryFee: 2.99, total: 3.97, placedAt: '2026-10-27T12:00:00.000Z' }

test('profile, cart and order snapshots survive JSON round trips', () => {
  for (const [value, validate] of [[profile, validProfile], [cart, validCart], [[order], validOrders]]) {
    assert.equal(validate(value), true)
    assert.deepEqual(decodeStored(JSON.stringify(value), validate, null), value)
  }
})

test('missing, corrupt and wrong-shaped storage falls back safely', () => {
  for (const raw of [null, '{invalid', 'null', '{}', '42', '"unexpected"']) {
    assert.deepEqual(decodeStored(raw, validCart, []), [])
  }
  assert.deepEqual(decodeStored('[]', validCart, cart), [])
})

test('profile rejects invalid diets and targets', () => {
  assert.equal(validProfile({ ...profile, preference: 'invalid' }), false)
  assert.equal(validProfile({ ...profile, preference: ['vegan'] }), false)
  assert.equal(validProfile({ ...profile, minProteinG: -1 }), false)
  assert.equal(validProfile({ ...profile, watchedNutrients: ['unknown'] }), false)
  assert.equal(validProfile({ ...profile, dailyTargets: { proteinG: 0 } }), false)
})

test('cart rejects invalid quantities, duplicates and malformed product data', () => {
  for (const quantity of [-1, 0, 1.5, Infinity, '2']) assert.equal(validCart([{ product, quantity }]), false)
  assert.equal(validCart([...cart, ...cart]), false)
  assert.equal(validCart([{ product: { ...product, price: -1 }, quantity: 1 }]), false)
  assert.equal(validCart([{ product: { ...product, nutrition: {} }, quantity: 1 }]), false)
})

test('order validation preserves historical products and rejects invalid records', () => {
  assert.equal(validOrders([{ ...order, items: [{ product: { ...product, id: 'retired-food' }, quantity: 1 }] }]), true)
  assert.equal(validOrders([{ ...order, placedAt: 'invalid' }]), false)
  assert.equal(validOrders([{ ...order, total: -1 }]), false)
  assert.equal(validOrders([{ ...order, items: [] }]), false)
  assert.equal(validOrders([order, order]), false)
  assert.equal(validOrders([{ ...order, deliveryLocation: { latitude: 35.99, longitude: -78.9 } }]), true)
  for (const deliveryLocation of [null, { latitude: 91, longitude: 0 }, { latitude: 0, longitude: '0' }]) {
    assert.equal(validOrders([{ ...order, deliveryLocation }]), false)
  }
})

test('new order tax and recipient details survive reload alongside legacy receipts', () => {
  const current = { ...order, id: 'NC-1043', recipientName: 'Demo Recipient', recipientPhone: '+19195550123',
    tax: 0.08, taxRate: 0.02, total: 4.05 }
  const mixed = [current, order]
  assert.equal(validOrders(mixed), true)
  assert.deepEqual(decodeStored(JSON.stringify(mixed), validOrders, []), mixed)
  for (const changes of [{ recipientName: ' ' }, { recipientPhone: 'invalid' }, { recipientPhone: 9195550123 },
    { tax: -0.01 }, { tax: null }, { taxRate: 2 }, { taxRate: undefined }]) {
    assert.equal(validOrders([{ ...current, ...changes }]), false)
  }
})
