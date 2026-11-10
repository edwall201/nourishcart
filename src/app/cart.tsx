import { router } from 'expo-router'
import { Fragment } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import SwipeToShop, { returnToShop } from '../components/SwipeToShop'
import Button from '../components/Button'
import { BackLinkLabel } from '../components/BackLink'
import PackageArt, { packageLook } from '../components/PackageArt'
import { useProfile } from '../state/profile'
import { describeProfile, matchesProfile } from '../lib/match'
import { useCart } from '../state/cart'
import { colors, fonts } from '../theme'
import type { CartItem } from '../types'

const money = (n: number) => `$${n.toFixed(2)}`

// Figma 10 Cart. Spacing follows the 390 × 844 frame (status bar = top 47 pt).
export default function Cart() {
  const { items, itemCount, subtotal, deliveryFee, tax, total, setQuantity } = useCart()
  const { profile } = useProfile()
  const mismatched = items.filter((i) => !matchesProfile(i.product, profile)).length

  return (
    <SwipeToShop><SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to Shop" onPress={returnToShop} hitSlop={12} style={styles.shopLink}>
          <BackLinkLabel label="Shop" />
        </Pressable>
        <Text style={styles.title}>Your basket</Text>
        <Text style={styles.subtitle}>
          {itemCount} {itemCount === 1 ? 'item' : 'items'} · Demonstration prices
        </Text>

        {items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Your basket is empty</Text>
            <Text style={styles.emptyBody}>Add groceries from the shop to get started.</Text>
            <View style={styles.emptyButton}>
              <Button title="Browse groceries" onPress={returnToShop} />
            </View>
          </View>
        ) : (
          <>
            {items.map((item, index) => (
              <Fragment key={item.product.id}>
                {index > 0 && <View style={styles.itemDivider} />}
                <CartRow item={item} onChangeQuantity={(q) => setQuantity(item.product.id, q)} />
              </Fragment>
            ))}

            <View style={styles.matchBox}>
              <Text style={styles.matchTitle}>
                {mismatched === 0
                  ? 'Your basket matches your filters'
                  : `${mismatched} ${mismatched === 1 ? 'item doesn’t' : 'items don’t'} match your filters`}
              </Text>
              <Text style={styles.matchBody}>{describeProfile(profile)}</Text>
            </View>

            <View style={styles.summary}>
              <SummaryRow label="Subtotal" value={money(subtotal)} />
              <SummaryRow label="Delivery" value={money(deliveryFee)} style={styles.deliveryRow} />
              <SummaryRow label="NC food tax (2%)" value={money(tax)} style={styles.deliveryRow} />
              <View style={styles.totalDivider} />
              <SummaryRow label="Total" value={money(total)} style={styles.totalRow} />
              <Text style={styles.taxNote}>Estimate for NC qualifying groceries, including delivery.</Text>
            </View>

            <View style={styles.checkout}>
              <Button title="Continue to checkout" onPress={() => router.push('/checkout')} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView></SwipeToShop>
  )
}

function CartRow({ item, onChangeQuantity }: { item: CartItem; onChangeQuantity: (q: number) => void }) {
  const { product, quantity } = item
  const look = packageLook(product)
  const diet = product.diet.includes('vegan') ? 'Vegan' : product.diet.includes('vegetarian') ? 'Vegetarian' : null
  const protein = product.nutrition.proteinG === null ? 'Protein unknown' : `${product.nutrition.proteinG} g protein`

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${product.name}`}
        onPress={() => router.push(`/product/${product.id}`)}
        style={[styles.art, { backgroundColor: look.background }]}
      >
        <PackageArt
          imageUrl={product.imageUrl}
          label={look.label}
          bodyColor={look.bodyColor}
          width={41}
          height={67.2}
          lidHeight={15.4}
          labelSize={8.6}
          labelTop={26.9}
          subSize={3.8}
          subTop={48}
        />
      </Pressable>

      <View style={styles.rowInfo}>
        <Text style={styles.name} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={styles.meta}>{[diet, protein].filter(Boolean).join(' · ')}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{money(product.price * quantity)}</Text>
          <View style={styles.stepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={quantity === 1 ? `Remove ${product.name}` : 'Decrease quantity'}
              onPress={() => onChangeQuantity(quantity - 1)}
              hitSlop={6}
              style={styles.stepperButton}
            >
              <Text style={styles.stepperSymbol}>−</Text>
            </Pressable>
            <Text style={styles.stepperValue}>{quantity}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
              onPress={() => onChangeQuantity(quantity + 1)}
              hitSlop={6}
              style={styles.stepperButton}
            >
              <Text style={styles.stepperSymbol}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  )
}

function SummaryRow({ label, value, style }: { label: string; value: string; style?: object }) {
  return (
    <View style={[styles.summaryRow, style]}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  shopLink: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingVertical: 4 },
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
    marginBottom: 14,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
  },

  // Item rows
  row: {
    flexDirection: 'row',
    gap: 15,
  },
  art: {
    width: 82,
    height: 96,
    borderRadius: 16,
    alignItems: 'center',
    paddingTop: 15.4,
  },
  rowInfo: {
    flex: 1,
  },
  name: {
    marginTop: 13,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.brandDark,
  },
  meta: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  priceRow: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  price: {
    marginBottom: 13,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.brandDark,
  },
  stepper: {
    width: 105,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.brandSoft,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperSymbol: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.brandDark,
  },
  stepperValue: {
    minWidth: 24,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.brandDark,
  },
  itemDivider: {
    height: 1,
    marginTop: 26,
    marginBottom: 22,
    backgroundColor: colors.brandSoft,
  },

  // Match box
  matchBox: {
    marginTop: 40,
    height: 76,
    paddingHorizontal: 16,
    paddingTop: 14,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
  },
  matchTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.brandDark,
  },
  matchBody: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },

  // Totals
  summary: {
    marginTop: 34,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deliveryRow: {
    marginTop: 19,
  },
  totalRow: {
    marginTop: 0,
  },
  summaryLabel: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },
  summaryValue: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.brandDark,
  },
  totalDivider: {
    height: 1,
    marginTop: 18,
    marginBottom: 22,
    backgroundColor: colors.brandSoft,
  },
  checkout: {
    marginTop: 35,
  },
  taxNote: { marginTop: 12, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted },

  // Empty state
  empty: {
    marginTop: 40,
    padding: 24,
    borderRadius: 16,
    backgroundColor: colors.brandTint,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.brandDark,
  },
  emptyBody: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
  },
  emptyButton: {
    marginTop: 20,
  },
})
