import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import BackLink from '../components/BackLink'
import Button from '../components/Button'
import DeliveryAddressField from '../components/DeliveryAddressField'
import type { Coordinates } from '../lib/geoapify'
import { normalizeRecipientPhone } from '../lib/recipient'
import { useCart } from '../state/cart'
import { useOrders } from '../state/orders'
import { colors, fonts } from '../theme'

const deliverySlots = ['Today · 5:00–6:00 PM', 'Today · 6:00–7:00 PM'] as const

// Figma 11 Checkout. Spacing follows the 390 × 844 frame (status bar = top 47 pt).
export default function Checkout() {
  const { items, subtotal, deliveryFee, tax, total, clearCart } = useCart()
  const { placeOrder } = useOrders()
  const [address, setAddress] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [recipientPhone, setRecipientPhone] = useState('')
  const [nameTouched, setNameTouched] = useState(false)
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [orderError, setOrderError] = useState<string | null>(null)
  const placing = useRef(false)
  const [deliveryLocation, setDeliveryLocation] = useState<Coordinates | undefined>()
  const [slot, setSlot] = useState<string>(deliverySlots[0])
  const [instructions, setInstructions] = useState('')

  const validName = recipientName.trim().length > 0
  const normalizedPhone = normalizeRecipientPhone(recipientPhone)
  const canPlaceOrder = items.length > 0 && address.trim() !== '' && validName && normalizedPhone !== null

  function handlePlaceOrder() {
    if (!canPlaceOrder || !normalizedPhone || placing.current) return
    placing.current = true
    setOrderError(null)
    try {
      const order = placeOrder({
        items,
        recipientName: recipientName.trim(),
        recipientPhone: normalizedPhone,
        address: address.trim(),
        deliveryLocation,
        deliverySlot: slot,
        instructions: instructions.trim() || undefined,
      })
      clearCart()
      router.replace({ pathname: '/order-confirmation', params: { id: order.id } })
    } catch {
      placing.current = false
      setOrderError('Couldn’t place your demo order. Check your delivery details and try again.')
    }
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
        <Text style={styles.subtitle}>Confirm the recipient, address, and delivery slot.</Text>

        <Text style={styles.fieldLabel}>Recipient name</Text>
        <TextInput accessibilityLabel="Recipient name" style={styles.input}
          placeholder="Full name" placeholderTextColor={colors.muted}
          value={recipientName} onChangeText={setRecipientName} onBlur={() => setNameTouched(true)}
          autoComplete="name" textContentType="name" autoCapitalize="words" maxLength={100} returnKeyType="next" />
        {nameTouched && !validName && <Text accessibilityRole="alert" style={styles.error}>Enter the recipient’s name.</Text>}

        <Text style={[styles.fieldLabel, styles.contactLabel]}>Recipient phone</Text>
        <TextInput accessibilityLabel="Recipient US phone number" style={styles.input}
          placeholder="(919) 555-0123" placeholderTextColor={colors.muted}
          value={recipientPhone} onChangeText={setRecipientPhone} onBlur={() => setPhoneTouched(true)}
          keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={25} />
        <Text style={styles.note}>10-digit US number; +1 is also accepted.</Text>
        {phoneTouched && !normalizedPhone && <Text accessibilityRole="alert" style={styles.error}>Enter a valid US phone number.</Text>}

        <Text style={[styles.fieldLabel, styles.contactLabel]}>Delivery address</Text>
        <DeliveryAddressField
          value={address}
          onChange={(text, coordinates) => {
            setAddress(text)
            setDeliveryLocation(coordinates)
          }}
        />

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

        <View style={styles.summary}>
          <PriceRow label="Subtotal" amount={subtotal} />
          <PriceRow label="Delivery" amount={deliveryFee} />
          <PriceRow label="NC food tax (2%)" amount={tax} />
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Order total</Text>
          <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
        </View>
        <Text style={styles.note}>Estimate for NC qualifying groceries, including delivery.</Text>
        <Text style={styles.demoNote}>Demo checkout · No payment will be collected.</Text>

        <View style={styles.placeOrder}>
          <Button title="Place demo order" onPress={handlePlaceOrder} disabled={!canPlaceOrder} />
          {!canPlaceOrder && (
            <Text style={[styles.note, styles.centered]}>
              {items.length === 0 ? 'Your basket is empty.'
                : !validName ? 'Enter the recipient’s name to continue.'
                : !normalizedPhone ? 'Enter a valid US phone number to continue.'
                : 'Enter a delivery address to continue.'}
            </Text>
          )}
          {orderError && <Text accessibilityRole="alert" style={styles.error}>{orderError}</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function PriceRow({ label, amount }: { label: string; amount: number }) {
  return <View style={styles.summaryRow}>
    <Text style={styles.totalLabel}>{label}</Text>
    <Text style={styles.totalValue}>${amount.toFixed(2)}</Text>
  </View>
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
  note: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  centered: {
    textAlign: 'center',
  },
  contactLabel: { marginTop: 20 },
  error: { marginTop: 8, fontFamily: fonts.regular, fontSize: 12, color: '#a52a2a' },
  summary: { marginTop: 32, gap: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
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
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
