import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { CartItem, Order } from '../types'

type PlaceOrderInput = {
  items: CartItem[]
  address: string
  deliverySlot: string
  instructions?: string
  subtotal: number
  deliveryFee: number
}

type OrdersContextValue = {
  orders: Order[] // newest first
  placeOrder: (input: PlaceOrderInput) => Order
  getOrder: (id: string) => Order | undefined
}

const OrdersContext = createContext<OrdersContextValue | null>(null)

const FIRST_ORDER_NUMBER = 1042

// Simulated orders — nothing is sent anywhere.
// TODO: persist orders locally (AsyncStorage) so they survive app restarts.
export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([])

  const placeOrder = useCallback(
    (input: PlaceOrderInput): Order => {
      const order: Order = {
        ...input,
        id: `NC-${FIRST_ORDER_NUMBER + orders.length}`,
        total: input.subtotal + input.deliveryFee,
        status: 'confirmed',
        placedAt: new Date().toISOString(),
      }
      setOrders((prev) => [order, ...prev])
      return order
    },
    [orders.length],
  )

  const value = useMemo<OrdersContextValue>(
    () => ({
      orders,
      placeOrder,
      getOrder: (id) => orders.find((o) => o.id === id),
    }),
    [orders, placeOrder],
  )

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
}

export function useOrders(): OrdersContextValue {
  const ctx = useContext(OrdersContext)
  if (!ctx) throw new Error('useOrders must be used inside <OrdersProvider>')
  return ctx
}
