import { router, useLocalSearchParams } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Button from '../components/Button'
import { useOrders } from '../state/orders'
import { colors, fonts } from '../theme'

// Figma 12 Order confirmation. Spacing follows the 390 × 844 frame (status bar = top 47 pt).
// No back link: the order is placed, so the only ways out are tracking it or shopping on.
export default function OrderConfirmation() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { getOrder } = useOrders()
  const order = id ? getOrder(id) : undefined

  const continueShopping = () => router.navigate('/shop')

  if (!order) {
    // e.g. an unknown id, or saved orders were discarded because they failed validation.
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, styles.notFoundTitle]}>Order not found</Text>
          <Text style={styles.subtitle}>We couldn’t find this order on this device.</Text>
          <View style={styles.notFoundButton}>
            <Button title="Continue shopping" onPress={continueShopping} />
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0)

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.check} accessibilityElementsHidden importantForAccessibility="no">
          <Text style={styles.checkMark}>✓</Text>
        </View>

        <Text style={styles.title} accessibilityRole="header">
          Your order is confirmed
        </Text>
        <Text style={styles.subtitle}>We’re getting your basket ready.</Text>

        <View style={[styles.card, styles.firstCard]}>
          <Text style={styles.cardTitle}>Order #{order.id}</Text>
          <Text style={styles.cardBody}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'} · Total ${order.total.toFixed(2)}
          </Text>
        </View>

        <View style={[styles.card, styles.secondCard]}>
          <Text style={styles.cardTitle}>Estimated delivery</Text>
          <Text style={styles.cardBody}>{order.deliverySlot}</Text>
        </View>

        {order.recipientName && (
          <View style={[styles.card, styles.secondCard]}>
            <Text style={styles.cardTitle}>Deliver to {order.recipientName}</Text>
            <Text style={styles.cardBody}>{order.recipientPhone}</Text>
          </View>
        )}

        <Text style={styles.note}>This is a simulated order for the course project.</Text>

        <View style={styles.primaryButton}>
          <Button title="Track order" onPress={() => router.replace({ pathname: '/order/[id]', params: { id: order.id } })} />
        </View>
        <View style={styles.secondaryButton}>
          <Button title="Continue shopping" variant="secondary" onPress={continueShopping} />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 57,
    paddingBottom: 24,
  },
  check: {
    alignSelf: 'center',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    paddingTop: 20,
  },
  checkMark: {
    fontFamily: fonts.regular,
    fontSize: 56,
    color: colors.brand,
  },
  title: {
    marginTop: 30,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.brandDark,
  },
  subtitle: {
    marginTop: 15,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },
  card: {
    minHeight: 76,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
  },
  firstCard: {
    marginTop: 45,
  },
  secondCard: {
    marginTop: 18,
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
  note: {
    marginTop: 44,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  primaryButton: {
    marginTop: 49,
  },
  secondaryButton: {
    marginTop: 16,
  },
  notFoundTitle: {
    marginTop: 0,
  },
  notFoundButton: {
    marginTop: 32,
  },
})
