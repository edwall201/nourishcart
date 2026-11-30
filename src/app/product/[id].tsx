import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Button from '../../components/Button'
import NutritionOverview from '../../components/NutritionOverview'
import PackageArt, { packageLook } from '../../components/PackageArt'
import QuantitySelector from '../../components/QuantitySelector'
import SwipeToShop, { returnToShop } from '../../components/SwipeToShop'
import { loadProduct } from '../../lib/catalog'
import type { Product } from '../../types'
import { matchesProfile } from '../../lib/match'
import { useCart } from '../../state/cart'
import { useProfile } from '../../state/profile'
import { colors, fonts, spacing } from '../../theme'

export default function ProductDetail() {
  const { id, barcode } = useLocalSearchParams<{ id: string; barcode?: string }>()
  return <ProductContent key={`${id}:${barcode ?? ''}`} id={id} barcode={barcode} />
}

function ProductContent({ id, barcode }: { id: string; barcode?: string }) {
  const [product, setProduct] = useState<Product | undefined>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    loadProduct(id, barcode, controller.signal).then((item) => {
      if (!controller.signal.aborted) setProduct(item)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load this product. Please try again.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [id, barcode, attempt])
  const { profile } = useProfile()
  const { addToCart, itemCount } = useCart()
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [addedQuantity, setAddedQuantity] = useState(0)
  const [addedId, setAddedId] = useState<string | null>(null)
  const [ingredientsOpen, setIngredientsOpen] = useState(false)
  const insets = useSafeAreaInsets()

  if (loading || error) return <View style={[styles.container, { paddingTop: insets.top }]}>
    <View style={styles.scrollContent}>
      <Pressable accessibilityRole="button" onPress={returnToShop} hitSlop={8} style={styles.backBtn}><Text style={styles.backLink}>‹ Shop</Text></Pressable>
      {loading ? <ActivityIndicator accessibilityLabel="Loading product" color={colors.brand} /> : <>
        <Text style={styles.bodyText}>{error}</Text>
        <Button title="Try again" onPress={() => { setError(null); setLoading(true); setAttempt((value) => value + 1) }} />
      </>}
    </View>
  </View>
  if (!product) return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.scrollContent}>
        <Pressable accessibilityRole="button" onPress={returnToShop} hitSlop={8} style={styles.backBtn}>
          <Text style={styles.backLink}>‹ Shop</Text>
        </Pressable>
        <Text style={styles.title}>Product not found</Text>
        <Text style={styles.subtitle}>This product was not found in the catalog.</Text>
        <Button title="Browse groceries" onPress={() => router.replace('/shop')} />
      </View>
    </View>
  )

  const look = packageLook(product)
  const matching = matchesProfile(product, profile)
  const hasCriteria = profile.preference !== 'none' || profile.avoidIngredients.length > 0
  const added = addedId === product.id
  const quantity = quantities[product.id] ?? 1
  const dietLabel = product.diet.includes('vegan') ? 'Vegan' : product.diet.includes('vegetarian') ? 'Vegetarian' : 'No label'

  return (
    <SwipeToShop>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

          <Pressable accessibilityRole="button" accessibilityLabel="Back to Shop" onPress={returnToShop} hitSlop={8} style={styles.backBtn}>
            <Text style={styles.backLink}>‹ Shop</Text>
          </Pressable>

          <View style={[styles.art, { backgroundColor: look.background }]}>
            <PackageArt imageUrl={product.imageUrl} label={look.label} bodyColor={look.bodyColor} width={171} height={130} lidHeight={30} labelSize={35} labelTop={32} subSize={16} subTop={84} />
          </View>

          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.subtitle}>{product.category} · {product.nutrition.servingSize} per serving</Text>

          <View style={styles.row}>
            <Text style={styles.price}>{product.priceAvailable === false ? 'Price unknown' : `$${product.price.toFixed(2)}`}</Text>
            {(product.diet.includes('vegan') || product.diet.includes('vegetarian')) && (
              <View style={[styles.dietChip, product.diet.includes('vegan') ? styles.veganChip : styles.vegChip]}>
                <Text style={styles.dietChipText}>{dietLabel}</Text>
              </View>
            )}
          </View>

          {hasCriteria && (
            <View style={[styles.matchBanner, matching ? styles.matchGreen : styles.matchAmber]}>
              <Text style={styles.matchBannerText}>
                {matching ? '✓ Fits your dietary preferences' : '⚠ Review your dietary preferences'}
              </Text>
            </View>
          )}

          <NutritionOverview
            key={product.id}
            nutrition={product.nutrition}
            profile={profile}
            onEdit={() => router.push({ pathname: '/onboarding', params: { edit: 'true', returnProductId: product.id } })}
          />

          <Button large title="Compare alternatives" variant="secondary" onPress={() => router.push({ pathname: '/compare/[id]', params: { id: product.catalogId ?? product.id, ...(product.upc ? { barcode: product.upc } : {}) } })} />

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: ingredientsOpen }}
            style={styles.accordion}
            onPress={() => setIngredientsOpen(!ingredientsOpen)}
          >
            <Text style={styles.accordionLabel}>Ingredients</Text>
            <Text style={styles.accordionCaret}>{ingredientsOpen ? '−' : '+'}</Text>
          </Pressable>
          {ingredientsOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.bodyText}>
                {product.ingredients ? product.ingredients.join(', ') + '.' : 'Unknown. Check the package label.'}
              </Text>
              {product.allergenNote && (
                <Text style={styles.allergenText}>{product.allergenNote}</Text>
              )}
            </View>
          )}

          <Text style={styles.disclaimer}>
            {product.source === 'spoonacular'
              ? 'Source: Spoonacular. Nutrition per 100 g; preparation can change values.'
              : 'Missing facts are unknown. Check the package label.'}
          </Text>
        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.qtyRow}>
            <Text style={styles.qtyLabel}>Quantity</Text>
            <QuantitySelector
              value={quantity}
              productName={product.name}
              onChange={(value) => setQuantities((current) => ({ ...current, [product.id]: value }))}
            />
          </View>
          <Button
            disabled={product.priceAvailable === false}
            title={product.priceAvailable === false ? 'Price unavailable' : `Add ${quantity} to cart · $${(product.price * quantity).toFixed(2)}`}
            onPress={() => { addToCart(product, quantity); setAddedId(product.id); setAddedQuantity(quantity) }}
          />
          {added && (
            <Text accessibilityLiveRegion="polite" style={styles.addedNote}>
              {addedQuantity} {addedQuantity === 1 ? 'item' : 'items'} added to your cart.
            </Text>
          )}
          <Button title={`View cart (${itemCount})`} variant="secondary" onPress={() => router.push('/cart')} />
        </View>
      </View>
    </SwipeToShop>
  )
}

const styles = StyleSheet.create({
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.xl, gap: spacing.md, paddingBottom: 20 },
  backBtn: { alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 10, paddingVertical: 6, justifyContent: 'center', borderRadius: 8, backgroundColor: colors.brandTint },
  backLink: { color: colors.brand, fontFamily: fonts.bold, fontSize: 14, lineHeight: 20 },
  art: { height: 170, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.brandDark },
  subtitle: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, marginTop: -4 },
  row: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', gap: 12 },
  price: { fontFamily: fonts.bold, fontSize: 28, color: colors.brandDark },
  dietChip: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  veganChip: { backgroundColor: colors.brand },
  vegChip: { backgroundColor: '#5a8a60' },
  unknownChip: { backgroundColor: colors.muted },
  dietChipText: { color: colors.surface, fontFamily: fonts.semibold, fontSize: 16 },
  matchBanner: { padding: 14, borderRadius: 12 },
  matchGreen: { backgroundColor: colors.brandSoft },
  matchAmber: { backgroundColor: '#f9edda' },
  matchBannerText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  accordion: { minHeight: 56, gap: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border },
  accordionLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  accordionCaret: { fontFamily: fonts.bold, fontSize: 20, color: colors.brand },
  accordionBody: { gap: 8, paddingBottom: 8 },
  bodyText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  allergenText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: '#805827' },
  disclaimer: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, textAlign: 'center' },
  bottomBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingTop: 12,
    gap: 8,
  },
  qtyRow: { flexWrap: 'wrap', gap: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  qtyLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  addedNote: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, textAlign: 'center' },
})
