import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { CartItem, Order, OrderStatus } from '../types'

type PlaceOrderInput = {
  items: CartItem[]
  address: string
  deliveryLocation?: Order['deliveryLocation']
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

// Simulated delivery: seconds after placing the order when each stage starts.
// Kept short so progress is visible during a demo.
export const ORDER_STAGES: { status: OrderStatus; label: string; description: string; startsAfterSec: number }[] = [
  { status: 'confirmed', label: 'Confirmed', description: 'Your order has been received.', startsAfterSec: 0 },
  { status: 'preparing', label: 'Preparing', description: 'Your groceries are being packed.', startsAfterSec: 20 },
  { status: 'out_for_delivery', label: 'Out for delivery', description: 'Your order is on its way.', startsAfterSec: 60 },
  { status: 'delivered', label: 'Delivered', description: 'Enjoy your groceries.', startsAfterSec: 120 },
]

// Index into ORDER_STAGES of the stage the order has reached at `now` (ms).
export function getOrderStageIndex(order: Order, now: number): number {
  const elapsedSec = (now - Date.parse(order.placedAt)) / 1000
  let index = 0
  ORDER_STAGES.forEach((stage, i) => {
    if (elapsedSec >= stage.startsAfterSec) index = i
  })
  return index
}

export function getOrderStatus(order: Order, now: number): OrderStatus {
  return ORDER_STAGES[getOrderStageIndex(order, now)].status
}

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
