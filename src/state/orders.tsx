import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react'
import type { CartItem, Order, OrderStatus } from '../types'
import { usePersistentState } from './usePersistentState'
import { validOrders } from './storageValidation'
import { calculateOrderPricing } from '../lib/orderPricing'
import { normalizeRecipientPhone } from '../lib/recipient'

type PlaceOrderInput = {
  items: CartItem[]
  address: string
  recipientName: string
  recipientPhone: string
  deliveryLocation?: Order['deliveryLocation']
  deliverySlot: string
  instructions?: string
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
export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders, ready] = usePersistentState<Order[]>('@nourishcart/orders/v1', [], validOrders)
  const nextOrderNumber = useRef(FIRST_ORDER_NUMBER)

  const placeOrder = useCallback(
    (input: PlaceOrderInput): Order => {
      const recipientName = input.recipientName.trim()
      const recipientPhone = normalizeRecipientPhone(input.recipientPhone)
      if (!recipientName || !recipientPhone) throw new Error('Enter a recipient name and valid US phone number.')
      if (input.items.length === 0 || !input.address.trim()) throw new Error('Add groceries and a delivery address before placing an order.')
      nextOrderNumber.current = orders.reduce((next, order) => Math.max(next, Number(order.id.slice(3)) + 1), nextOrderNumber.current)
      const order: Order = {
        ...input,
        recipientName,
        recipientPhone,
        ...calculateOrderPricing(input.items),
        id: `NC-${nextOrderNumber.current++}`,
        placedAt: new Date().toISOString(),
      }
      setOrders((prev) => [order, ...prev])
      return order
    },
    [orders, setOrders],
  )

  const value = useMemo<OrdersContextValue>(
    () => ({
      orders,
      placeOrder,
      getOrder: (id) => orders.find((o) => o.id === id),
    }),
    [orders, placeOrder],
  )

  if (!ready) return null
  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
}

export function useOrders(): OrdersContextValue {
  const ctx = useContext(OrdersContext)
  if (!ctx) throw new Error('useOrders must be used inside <OrdersProvider>')
  return ctx
}
