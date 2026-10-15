import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import BackLink from '../components/BackLink'
import Button from '../components/Button'
import Chip from '../components/Chip'
import { DELIVERY_FEE, useCart } from '../state/cart'
import { useOrders } from '../state/orders'
import { colors, fonts } from '../theme'

const deliverySlots = ['Today · 5:00–6:00 PM', 'Today · 6:00–7:00 PM'] as const

// Figma 11 Checkout. Spacing follows the 390 × 844 frame (status bar = top 47 pt).
export default function Checkout() {
  const { items, subtotal, clearCart } = useCart()
  const { placeOrder } = useOrders()
  const [address, setAddress] = useState('')
  const [slot, setSlot] = useState<string>(deliverySlots[0])
  const [instructions, setInstructions] = useState('')
  const [locationNote, setLocationNote] = useState<string | null>(null)

  const canPlaceOrder = items.length > 0 && address.trim() !== ''

  function handleUseLocation() {
    // TODO: expo-location + Geoapify reverse geocoding, with a permission-denied fallback.
    setLocationNote('Location lookup isn’t connected yet — type your address above.')
  }

  function handlePlaceOrder() {
    const order = placeOrder({
      items,
      address: address.trim(),
      deliverySlot: slot,
      instructions: instructions.trim() || undefined,
      subtotal,
      deliveryFee: DELIVERY_FEE,
    })
    clearCart()
    router.replace({ pathname: '/order-confirmation', params: { id: order.id } })
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <BackLink label="Cart" href="/cart" />
        <Text style={styles.title}>Delivery details</Text>
        <Text style={styles.subtitle}>Confirm your address and delivery slot.</Text>

        <Text style={styles.fieldLabel}>Delivery address</Text>
        <TextInput
          style={styles.input}
          placeholder="Search for your address"
          placeholderTextColor={colors.brandDark}
          value={address}
          onChangeText={setAddress}
          autoComplete="street-address"
          textContentType="fullStreetAddress"
          returnKeyType="done"
        />
        <Chip label="Use my location" onPress={handleUseLocation} style={styles.locationButton} />
        {locationNote && <Text style={styles.note}>{locationNote}</Text>}

        <Text style={styles.sectionTitle}>Delivery slot</Text>
        {deliverySlots.map((s, index) => {
          const selected = s === slot
          return (
            <Pressable
              key={s}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setSlot(s)}
              style={[styles.slot, index > 0 && styles.slotSpacing, selected ? styles.slotSelected : styles.slotIdle]}
            >
              <Text style={[styles.slotTitle, selected && styles.slotTitleSelected]}>{s}</Text>
              {selected && <Text style={styles.slotSubtitle}>Simulated delivery window</Text>}
            </Pressable>
          )
        })}

        <Text style={[styles.fieldLabel, styles.instructionsLabel]}>Delivery instructions</Text>
        <TextInput
          style={styles.input}
          placeholder="Optional: leave at door…"
          placeholderTextColor={colors.brandDark}
          value={instructions}
          onChangeText={setInstructions}
          returnKeyType="done"
        />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Order total</Text>
          <Text style={styles.totalValue}>${(subtotal + DELIVERY_FEE).toFixed(2)}</Text>
        </View>
        <Text style={styles.demoNote}>Demo checkout · No payment will be collected.</Text>

        <View style={styles.placeOrder}>
          <Button title="Place demo order" onPress={handlePlaceOrder} disabled={!canPlaceOrder} />
          {!canPlaceOrder && (
            <Text style={[styles.note, styles.centered]}>
              {items.length === 0 ? 'Your basket is empty.' : 'Enter a delivery address to continue.'}
            </Text>
          )}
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
    paddingTop: 12,
    paddingBottom: 24,
  },
  title: {
    marginTop: 8,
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
  fieldLabel: {
    marginTop: 9,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
  },
  input: {
    marginTop: 9,
    height: 50,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.brandSoft,
    backgroundColor: colors.surface,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.brandDark,
  },
  locationButton: {
    marginTop: 17,
    width: 180,
  },
  note: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  centered: {
    textAlign: 'center',
  },
  sectionTitle: {
    marginTop: 28,
    marginBottom: 15,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.brandDark,
  },
  slot: {
    height: 68,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  slotSpacing: {
    marginTop: 12,
  },
  slotSelected: {
    backgroundColor: colors.brandTint,
    borderColor: colors.brand,
  },
  slotIdle: {
    backgroundColor: colors.surface,
    borderColor: colors.brandSoft,
  },
  slotTitle: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.brandDark,
  },
  slotTitleSelected: {
    fontFamily: fonts.bold,
  },
  slotSubtitle: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  instructionsLabel: {
    marginTop: 24,
  },
  totalRow: {
    marginTop: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },
  totalValue: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.brandDark,
  },
  demoNote: {
    marginTop: 20,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  placeOrder: {
    marginTop: 27,
  },
})
