import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import { BackLinkLabel } from '../../components/BackLink'
import OrderProgress from '../../components/OrderProgress'
import PackageArt, { packageLook } from '../../components/PackageArt'
import Screen from '../../components/Screen'
import { getOrderStageIndex, ORDER_STAGES, useOrders } from '../../state/orders'
import { colors, fonts } from '../../theme'
import type { CartItem } from '../../types'

const money = (amount: number) => `$${amount.toFixed(2)}`

export default function OrderDetails() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>()
  const { getOrder } = useOrders()
  const order = typeof id === 'string' ? getOrder(id) : undefined
  const [now, setNow] = useState(() => Date.now())
  const stageIndex = order ? getOrderStageIndex(order, now) : 0
  const inProgress = Boolean(order) && stageIndex < ORDER_STAGES.length - 1
  const itemCount = order?.items.reduce((count, item) => count + item.quantity, 0) ?? 0

  useEffect(() => {
    if (!inProgress) return
    const timer = setInterval(() => setNow(Date.now()), 2000)
    return () => clearInterval(timer)
  }, [id, inProgress])

  const backToOrders = () => router.dismissTo('/orders')

  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to Your orders"
        onPress={backToOrders} hitSlop={12} style={styles.back}>
        <BackLinkLabel label="Your orders" />
      </Pressable>
      {!order ? (
        <>
          <Text accessibilityRole="header" style={styles.title}>Order not found</Text>
          <Text style={styles.body}>We couldn’t find this order on this device.</Text>
          <Button title="View your orders" onPress={backToOrders} />
        </>
      ) : (
        <>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Order #{order.id}</Text>
            <Text style={styles.body}>Placed {new Date(order.placedAt).toLocaleString()}</Text>
            <Text style={styles.status}>{ORDER_STAGES[stageIndex].label}</Text>
          </View>

          <Text accessibilityRole="header" style={styles.sectionTitle}>Items ordered</Text>
          <Text style={styles.body}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'} · Prices at time of order
          </Text>
          <View style={styles.card}>
            {order.items.map((item, index) => (
              <OrderItem key={item.product.id} item={item} first={index === 0} />
            ))}
          </View>

          <View style={styles.card}>
            <AmountRow label="Subtotal" amount={order.subtotal} />
            <AmountRow label="Delivery" amount={order.deliveryFee} />
            {order.tax !== undefined ? (
              <AmountRow label={`NC food tax (${((order.taxRate ?? 0.02) * 100).toFixed(0)}%)`} amount={order.tax} />
            ) : <Text style={styles.body}>Tax was not recorded for this older order.</Text>}
            <View style={styles.divider} />
            <AmountRow label="Total" amount={order.total} total />
          </View>

          <Text accessibilityRole="header" style={styles.sectionTitle}>Delivery details</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Recipient</Text>
            <Text style={styles.address}>{order.recipientName || 'Not recorded for this older order.'}</Text>
            <Text style={styles.label}>Phone</Text>
            <Text style={styles.body}>{order.recipientPhone || 'Not recorded for this older order.'}</Text>
            <Text style={styles.label}>Delivery address</Text>
            <Text style={styles.address}>{order.address}</Text>
            <Text style={styles.label}>Selected delivery window</Text>
            <Text style={styles.body}>{order.deliverySlot}</Text>
            <Text style={styles.label}>Delivery instructions</Text>
            <Text style={styles.body}>{order.instructions || 'No delivery instructions.'}</Text>
          </View>

          <Text accessibilityRole="header" style={styles.sectionTitle}>Delivery progress</Text>
          <OrderProgress stageIndex={stageIndex} />
          <Text style={styles.body}>Delivery progress and prices are simulated. No payment was collected.</Text>
          <Button title="Continue shopping" variant="secondary" onPress={() => router.dismissTo('/shop')} />
        </>
      )}
    </Screen>
  )
}

function OrderItem({ item: { product, quantity }, first }: { item: CartItem; first: boolean }) {
  const look = packageLook(product)
  // Read the order snapshot so catalog changes never alter this receipt.
  return (
    <View style={[styles.item, !first && styles.itemBorder]}>
      <View style={[styles.art, { backgroundColor: look.background }]}>
        <PackageArt imageUrl={product.imageUrl} label={look.label} bodyColor={look.bodyColor}
          width={40} height={56} lidHeight={10} labelSize={9} labelTop={20} subSize={3} subTop={40} />
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{product.name}</Text>
        <Text style={styles.body}>{product.nutrition.servingSize} per unit</Text>
        <Text style={styles.body}>Qty {quantity} × {money(product.price)}</Text>
        <Text style={styles.itemTotal}>{money(product.price * quantity)}</Text>
      </View>
    </View>
  )
}

function AmountRow({ label, amount, total = false }: { label: string; amount: number; total?: boolean }) {
  return (
    <View style={styles.amountRow}>
      <Text style={total ? styles.total : styles.body}>{label}</Text>
      <Text style={total ? styles.total : styles.amount}>{money(amount)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingVertical: 4 },
  header: { gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.brandDark },
  sectionTitle: { marginTop: 12, fontFamily: fonts.bold, fontSize: 18, color: colors.brandDark },
  body: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.muted },
  status: { alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 12, paddingHorizontal: 12,
    paddingVertical: 6, backgroundColor: colors.brandTint, color: colors.brand, fontFamily: fonts.bold, fontSize: 13 },
  card: { gap: 12, padding: 16, borderRadius: 16, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  itemBorder: { paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  art: { width: 64, height: 76, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1, gap: 4 },
  itemName: { fontFamily: fonts.bold, fontSize: 16, color: colors.brandDark },
  itemTotal: { fontFamily: fonts.bold, fontSize: 15, color: colors.brandDark, marginTop: 4 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  amount: { fontFamily: fonts.semibold, fontSize: 14, color: colors.brandDark },
  total: { fontFamily: fonts.bold, fontSize: 17, color: colors.brandDark },
  divider: { height: 1, backgroundColor: colors.border },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.brandDark },
  address: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.brandDark },
})
