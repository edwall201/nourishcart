import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Chip from '../../components/Chip'
import { getOrderStageIndex, ORDER_STAGES, useOrders } from '../../state/orders'
import { colors, fonts } from '../../theme'
import type { Order } from '../../types'

const STEP_HEIGHT = 88 // distance between timeline dots in Figma
const DOT_SIZE = 23

const TICK_MS = 2000

// Figma 13 Orders and tracking. Spacing follows the 390 × 844 frame (status bar = top 47 pt).
export default function Orders() {
  const { orders } = useOrders()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  // Tick while any order is still in progress so the simulated status advances.
  const inProgress = orders.some((o) => getOrderStageIndex(o, now) < ORDER_STAGES.length - 1)
  useEffect(() => {
    if (!inProgress) return
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [inProgress])

  const selected = orders.find((o) => o.id === selectedId) ?? orders[0]

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          Your orders
        </Text>
        <Text style={styles.subtitle}>Follow your grocery delivery.</Text>

        {!selected ? (
          <View style={styles.empty}>
            <Text style={styles.cardTitle}>No orders yet</Text>
            <Text style={styles.cardBody}>Orders you place will show up here.</Text>
            <Chip label="Start shopping" onPress={() => router.navigate('/shop')} style={styles.emptyButton} />
          </View>
        ) : (
          <>
            {orders.map((order, index) => (
              <OrderCard
                key={order.id}
                order={order}
                now={now}
                first={index === 0}
                // Only outline the selection when there is more than one order to choose from.
                highlighted={orders.length > 1 && order.id === selected.id}
                onPress={() => setSelectedId(order.id)}
              />
            ))}

            <Text style={styles.sectionTitle}>Delivery progress</Text>
            <Timeline stageIndex={getOrderStageIndex(selected, now)} />

            <Text style={styles.note}>Delivery progress is simulated in this prototype.</Text>
            <Chip label="Shop again" onPress={() => router.navigate('/shop')} style={styles.shopAgain} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function OrderCard({
  order,
  now,
  first,
  highlighted,
  onPress,
}: {
  order: Order
  now: number
  first: boolean
  highlighted: boolean
  onPress: () => void
}) {
  const stage = ORDER_STAGES[getOrderStageIndex(order, now)]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: highlighted }}
      onPress={onPress}
      style={[styles.card, first ? styles.firstCard : styles.nextCard, highlighted && styles.cardHighlighted]}
    >
      <Text style={styles.cardTitle}>
        Order #{order.id} · {stage.label}
      </Text>
      <Text style={styles.cardBody}>
        {order.deliverySlot} · ${order.total.toFixed(2)}
      </Text>
    </Pressable>
  )
}

function Timeline({ stageIndex }: { stageIndex: number }) {
  return (
    <View style={styles.timeline}>
      <View style={styles.timelineLine} />
      {ORDER_STAGES.map((stage, i) => {
        const reached = i <= stageIndex
        return (
          <View
            key={stage.status}
            style={styles.step}
            accessible
            accessibilityLabel={`${stage.label}${reached ? ', done' : ', pending'}. ${stage.description}`}
          >
            <View style={[styles.dot, { backgroundColor: reached ? colors.brand : colors.brandSoft }]} />
            <Text style={[styles.stepLabel, { color: reached ? colors.brandDark : colors.muted }]}>{stage.label}</Text>
            <Text style={styles.stepDescription}>{stage.description}</Text>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 11,
    paddingBottom: 24,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 28,
    color: colors.brandDark,
  },
  subtitle: {
    marginTop: 7,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
  },

  // Order cards
  card: {
    height: 76,
    paddingHorizontal: 16,
    paddingTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.brandTint,
    backgroundColor: colors.brandTint,
  },
  firstCard: {
    marginTop: 31,
  },
  nextCard: {
    marginTop: 12,
  },
  cardHighlighted: {
    borderColor: colors.brand,
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.brandDark,
  },
  cardBody: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },

  // Timeline
  sectionTitle: {
    marginTop: 32,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.brandDark,
  },
  timeline: {
    marginTop: 27,
  },
  timelineLine: {
    position: 'absolute',
    left: 19,
    top: 2,
    width: 3,
    height: (ORDER_STAGES.length - 1) * STEP_HEIGHT + 7,
    borderRadius: 1,
    backgroundColor: colors.brandSoft,
  },
  step: {
    height: STEP_HEIGHT,
    paddingLeft: 51,
  },
  dot: {
    position: 'absolute',
    left: 9,
    top: 0,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  stepLabel: {
    marginTop: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  stepDescription: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  note: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  shopAgain: {
    marginTop: 21,
    width: 150,
  },

  // Empty state
  empty: {
    marginTop: 31,
    padding: 16,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
  },
  emptyButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
  },
})
