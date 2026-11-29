import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Button from '../../components/Button'
import NutritionOverview from '../../components/NutritionOverview'
import PackageArt, { packageLook } from '../../components/PackageArt'
import QuantitySelector from '../../components/QuantitySelector'
import SwipeToShop, { returnToShop } from '../../components/SwipeToShop'
import { loadProduct } from '../../lib/catalog'
import type { Product } from '../../types'
import { matchesProfile } from '../../lib/match'
import { profileExplanation } from '../../lib/profileExplanation'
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
  const [dietModalOpen, setDietModalOpen] = useState(false)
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
        <Button large title="Browse groceries" onPress={() => router.replace('/shop')} />
      </View>
    </View>
  )

  const look = packageLook(product.id)
  const matching = matchesProfile(product, profile)
  const hasCriteria = profile.preference !== 'none' || profile.avoidIngredients.length > 0
  const added = addedId === product.id
  const quantity = quantities[product.id] ?? 1
  const dietLabel = product.diet.includes('vegan') ? 'Vegan' : product.diet.includes('vegetarian') ? 'Vegetarian' : 'No label'
  const reasons = profileExplanation(product, profile)

  return (
    <SwipeToShop>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

          <Pressable accessibilityRole="button" accessibilityLabel="Back to Shop" onPress={returnToShop} hitSlop={8} style={styles.backBtn}>
            <Text style={styles.backLink}>‹ Shop</Text>
          </Pressable>

          <View style={[styles.art, { backgroundColor: look.background }]}>
            {product.imageUrl ? <Image source={{ uri: product.imageUrl }} style={{ width: '100%', height: 150 }} resizeMode="contain" /> : id === 'tofu' || id === 'seitan' ? <PackageArt label={look.label} bodyColor={look.bodyColor} width={171} height={130} lidHeight={30} labelSize={35} labelTop={32} subSize={16} subTop={84} /> : <Text style={styles.subtitle}>Product image unavailable</Text>}
          </View>

          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.subtitle}>{product.category} · {product.nutrition.servingSize} per serving</Text>

          <View style={styles.row}>
            <Text style={styles.price}>{product.priceAvailable === false ? 'Price unknown' : `$${product.price.toFixed(2)}`}</Text>
            <View style={[styles.dietChip, product.diet.includes('vegan') ? styles.veganChip : product.diet.includes('vegetarian') ? styles.vegChip : styles.unknownChip]}>
              <Text style={styles.dietChipText}>{dietLabel}</Text>
            </View>
          </View>

          {hasCriteria && (
            <Pressable
              accessibilityRole="button"
              style={[styles.matchBanner, matching ? styles.matchGreen : styles.matchAmber]}
              onPress={() => setDietModalOpen(true)}
            >
              <Text style={styles.matchBannerText}>
                {matching ? '✓ Fits your dietary preferences' : '⚠ Review your dietary preferences'}
              </Text>
              <Text style={styles.matchCaret}>Details ›</Text>
            </Pressable>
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

          <Text style={styles.disclaimer}>Missing nutrition and ingredients are unknown. Check the package label.</Text>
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

      <Modal
        visible={dietModalOpen}
        animationType="slide"
        transparent
        presentationStyle="overFullScreen"
        onRequestClose={() => setDietModalOpen(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setDietModalOpen(false)}>
          <Pressable style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 24) }]} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Dietary match</Text>
            <View style={[styles.matchResult, matching ? styles.matchGreen : styles.matchAmber]}>
              <Text style={styles.matchResultText}>
                {matching ? '✓ Fits your dietary preferences' : '⚠ Does not fully match your preferences'}
              </Text>
            </View>
            {reasons.length > 0
              ? reasons.map((reason) => (
                <View key={reason} style={styles.reasonRow}>
                  <Text style={styles.reasonDot}>•</Text>
                  <Text style={styles.reasonText}>{reason}</Text>
                </View>
              ))
              : <Text style={styles.bodyText}>No specific criteria to check. Set preferences to see details.</Text>
            }
            <Pressable
              accessibilityRole="button"
              style={styles.preferenceButton}
              onPress={() => { setDietModalOpen(false); router.push({ pathname: '/onboarding', params: { edit: 'true', returnProductId: product.id } }) }}
            >
              <Text style={styles.link}>Edit your preferences ›</Text>
            </Pressable>
            <Button large title="Close" variant="secondary" onPress={() => setDietModalOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </SwipeToShop>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.xl, gap: spacing.md, paddingBottom: 20 },
  backBtn: { alignSelf: 'flex-start', minHeight: 36, paddingHorizontal: 10, paddingVertical: 6, justifyContent: 'center', borderRadius: 8, backgroundColor: colors.brandTint },
  backLink: { color: colors.brand, fontFamily: fonts.bold, fontSize: 14, lineHeight: 20 },
  art: { height: 170, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.brandDark },
  subtitle: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, marginTop: -4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  price: { fontFamily: fonts.bold, fontSize: 28, color: colors.brandDark },
  dietChip: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  veganChip: { backgroundColor: colors.brand },
  vegChip: { backgroundColor: '#5a8a60' },
  unknownChip: { backgroundColor: colors.muted },
  dietChipText: { color: colors.surface, fontFamily: fonts.semibold, fontSize: 16 },
  matchBanner: { minHeight: 60, flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 12, gap: 8 },
  matchGreen: { backgroundColor: colors.brandSoft },
  matchAmber: { backgroundColor: '#f9edda' },
  matchBannerText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark, flex: 1 },
  matchCaret: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brand },
  accordion: { minHeight: 56, gap: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border },
  accordionLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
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
    paddingTop: 16,
    gap: 12,
  },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  qtyLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  addedNote: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, textAlign: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 4 },
  modalTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.brandDark },
  matchResult: { padding: 12, borderRadius: 12 },
  matchResultText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  reasonRow: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  reasonDot: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, marginTop: 2 },
  reasonText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.muted, flex: 1 },
  preferenceButton: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.brandTint },
  link: { fontFamily: fonts.semibold, color: colors.brand, fontSize: 16, paddingVertical: 4 },
})
