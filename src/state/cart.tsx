import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import type { CartItem, Product } from '../types'

export const DELIVERY_FEE = 2.99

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
  addToCart: (product: Product, quantity?: number) => void
  setQuantity: (productId: string, quantity: number) => void
  removeFromCart: (productId: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

// TODO: persist cart locally (AsyncStorage) so it survives app restarts.
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(reducer, [])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
      addToCart: (product, quantity = 1) => dispatch({ type: 'add', product, quantity }),
      setQuantity: (productId, quantity) => dispatch({ type: 'setQuantity', productId, quantity }),
      removeFromCart: (productId) => dispatch({ type: 'remove', productId }),
      clearCart: () => dispatch({ type: 'clear' }),
    }),
    [items],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
