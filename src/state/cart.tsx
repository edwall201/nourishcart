import { createContext, useContext, useMemo, type ReactNode } from 'react'
import type { CartItem, Product } from '../types'
import { usePersistentState } from './usePersistentState'
import { validCart } from './storageValidation'
import { calculateOrderPricing } from '../lib/orderPricing'

export { DELIVERY_FEE } from '../lib/orderPricing'

type Action =
  | { type: 'add'; product: Product; quantity: number }
  | { type: 'setQuantity'; productId: string; quantity: number }
  | { type: 'remove'; productId: string }
  | { type: 'clear' }

function reducer(items: CartItem[], action: Action): CartItem[] {
  switch (action.type) {
    case 'add': {
      const existing = items.find((i) => i.product.id === action.product.id)
      if (existing) {
        return items.map((i) =>
          i.product.id === action.product.id ? { ...i, quantity: i.quantity + action.quantity } : i,
        )
      }
      return [...items, { product: action.product, quantity: action.quantity }]
    }
    case 'setQuantity':
      if (action.quantity <= 0) return items.filter((i) => i.product.id !== action.productId)
      return items.map((i) =>
        i.product.id === action.productId ? { ...i, quantity: action.quantity } : i,
      )
    case 'remove':
      return items.filter((i) => i.product.id !== action.productId)
    case 'clear':
      return []
  }
}

type CartContextValue = {
  items: CartItem[]
  itemCount: number
  subtotal: number
  deliveryFee: number
  tax: number
  taxRate: number
  total: number
  addToCart: (product: Product, quantity?: number) => void
  setQuantity: (productId: string, quantity: number) => void
  removeFromCart: (productId: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems, ready] = usePersistentState<CartItem[]>('@nourishcart/cart/v1', [], validCart)

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount: items.reduce((n, i) => n + i.quantity, 0),
      ...calculateOrderPricing(items),
      addToCart: (product, quantity = 1) => {
        if (Number.isSafeInteger(quantity) && quantity > 0) setItems((current) => reducer(current, { type: 'add', product, quantity }))
      },
      setQuantity: (productId, quantity) => {
        if (Number.isSafeInteger(quantity)) setItems((current) => reducer(current, { type: 'setQuantity', productId, quantity }))
      },
      removeFromCart: (productId) => setItems((current) => reducer(current, { type: 'remove', productId })),
      clearCart: () => setItems([]),
    }),
    [items, setItems],
  )

  if (!ready) return null
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
