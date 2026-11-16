import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View, useAnimatedValue } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Chip from '../../components/Chip'
import OrderProgress from '../../components/OrderProgress'
import { getOrderStageIndex, getOrderStatus, ORDER_STAGES, useOrders } from '../../state/orders'
import { colors, fonts } from '../../theme'
import type { Order } from '../../types'

const TICK_MS = 2000
const ORDER_TABS = ['Current', 'Past'] as const
type OrderTab = typeof ORDER_TABS[number]

// Figma 13 Orders and tracking. Spacing follows the 390 × 844 frame (status bar = top 47 pt).
export default function Orders() {
  const { orders } = useOrders()
  const [activeTab, setActiveTab] = useState<OrderTab>('Current')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [tabWidth, setTabWidth] = useState(0)
  const [reduceMotion, setReduceMotion] = useState(true)
  const indicatorX = useAnimatedValue(0)
  const contentOpacity = useAnimatedValue(1)
  const previousTab = useRef(activeTab)

  useEffect(() => {
    let active = true
    let preferenceChanged = false
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      preferenceChanged = true
      setReduceMotion(enabled)
    })
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active && !preferenceChanged) setReduceMotion(enabled)
    }).catch(() => {})
    return () => {
      active = false
      subscription.remove()
    }
  }, [])

  useEffect(() => {
    const changed = previousTab.current !== activeTab
    previousTab.current = activeTab
    const targetX = activeTab === 'Past' ? tabWidth : 0
    if (reduceMotion || tabWidth === 0) {
      indicatorX.setValue(targetX)
      contentOpacity.setValue(1)
      return
    }
    if (changed) contentOpacity.setValue(0.5)
    const animation = Animated.parallel([
      Animated.spring(indicatorX, {
        toValue: targetX,
        stiffness: 250,
        damping: 25,
        mass: 0.8,
        overshootClamping: true,
        useNativeDriver: true,
      }),
      Animated.timing(contentOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ])
    animation.start()
    return () => animation.stop()
  }, [activeTab, tabWidth, reduceMotion, indicatorX, contentOpacity])

  // Refresh after returning from another screen.
  useFocusEffect(useCallback(() => {
    setNow(Date.now())
  }, []))

  // Tick while any order is still in progress so the simulated status advances.
  const inProgress = orders.some((o) => getOrderStageIndex(o, now) < ORDER_STAGES.length - 1)
  useEffect(() => {
    if (!inProgress) return
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [inProgress])

  const visibleOrders = orders.filter((order) =>
    (getOrderStatus(order, now) === 'delivered') === (activeTab === 'Past'))
  const selected = visibleOrders.find((o) => o.id === selectedId) ?? visibleOrders[0]

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          Your orders
        </Text>
        <Text style={styles.subtitle}>Follow your grocery delivery.</Text>

        <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Order history"
          onLayout={({ nativeEvent }) => setTabWidth(Math.max(0, (nativeEvent.layout.width - 8) / 2))}>
          <Animated.View
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.tabIndicator, { width: tabWidth, transform: [{ translateX: indicatorX }] }]}
          />
          {ORDER_TABS.map((tab) => (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === tab }}
              onPress={() => {
                if (activeTab === tab) return
                setNow(Date.now())
                setActiveTab(tab)
                setSelectedId(null)
              }}
              style={styles.tab}
            >
              <Text style={[styles.tabLabel, activeTab === tab && styles.tabLabelSelected]}>{tab}</Text>
            </Pressable>
          ))}
        </View>

        <Animated.View style={{ opacity: contentOpacity }}>
          {!selected ? (
            <View style={styles.empty}>
              <Text style={styles.cardTitle}>{activeTab === 'Current' ? 'No current orders' : 'No past orders'}</Text>
              <Text style={styles.cardBody}>
                {activeTab === 'Current'
                  ? 'Orders in progress will show up here.'
                  : 'Delivered orders will show up here.'}
              </Text>
              <Chip label="Start shopping" onPress={() => router.navigate('/shop')} style={styles.emptyButton} />
            </View>
          ) : (
            <>
              {visibleOrders.map((order, index) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  now={now}
                  first={index === 0}
                  // Only outline the selection when there is more than one order to choose from.
                  highlighted={visibleOrders.length > 1 && order.id === selected.id}
                  onPress={() => {
                    setSelectedId(order.id)
                    router.push({ pathname: '/order/[id]', params: { id: order.id } })
                  }}
                />
              ))}

              {activeTab === 'Current' && (
                <>
                  <Text style={styles.sectionTitle}>Delivery progress</Text>
                  <OrderProgress stageIndex={getOrderStageIndex(selected, now)} />
                  <Text style={styles.note}>Delivery progress is simulated in this prototype.</Text>
                </>
              )}
              <Chip label="Shop again" onPress={() => router.navigate('/shop')} style={styles.shopAgain} />
            </>
          )}
        </Animated.View>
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
      accessibilityLabel={`View details for order ${order.id}, ${stage.label}`}
      accessibilityState={{ selected: highlighted }}
      onPress={onPress}
      style={[styles.card, first ? styles.firstCard : styles.nextCard, highlighted && styles.cardHighlighted]}
    >
      <Text style={styles.cardTitle}>
        Order #{order.id} · {stage.label}
      </Text>
      <Text style={styles.cardBody}>
        {new Date(order.placedAt).toLocaleDateString()} · ${order.total.toFixed(2)}
      </Text>
      <Text style={styles.detailsLink}>View items & details ›</Text>
    </Pressable>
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
  tabs: {
    flexDirection: 'row',
    marginTop: 24,
    padding: 4,
    borderRadius: 12,
    backgroundColor: colors.brandSoft,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  tabIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 9,
    backgroundColor: colors.surface,
  },
  tabLabel: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.muted,
  },
  tabLabelSelected: {
    fontFamily: fonts.bold,
    color: colors.brandDark,
  },

  // Order cards
  card: {
    minHeight: 104,
    paddingBottom: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.brandTint,
    backgroundColor: colors.brandTint,
  },
  firstCard: {
    marginTop: 20,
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

  detailsLink: {
    marginTop: 10,
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.brand,
  },

  // Timeline
  sectionTitle: {
    marginTop: 32,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.brandDark,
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
    marginTop: 20,
    padding: 16,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
  },
  emptyButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
  },
})
