import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Button from '../../components/Button'
import { BackLinkLabel } from '../../components/BackLink'
import NutritionOverview from '../../components/NutritionOverview'
import PackageArt, { packageLook } from '../../components/PackageArt'
import QuantitySelector from '../../components/QuantitySelector'
import SwipeToShop, { returnToShop } from '../../components/SwipeToShop'
import { useProducts } from '../../state/ProductsProvider'
import { matchesProfile } from '../../lib/match'
import { useCart } from '../../state/cart'
import { useProfile } from '../../state/profile'
import { colors, fonts, spacing } from '../../theme'

export default function ProductDetail() {
  const { getProduct, loading, error } = useProducts()
  const { id } = useLocalSearchParams<{ id: string }>()
  const product = useMemo(() => getProduct(id), [getProduct, id])
  const { profile } = useProfile()
  const { addToCart, itemCount } = useCart()
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [addedQuantity, setAddedQuantity] = useState(0)
  const [addedId, setAddedId] = useState<string | null>(null)
  const [ingredientsOpen, setIngredientsOpen] = useState(false)
  const insets = useSafeAreaInsets()

  if (loading) return <View style={styles.status}><ActivityIndicator color={colors.brand} /></View>
  if (error) return <View style={styles.status}><Text style={styles.subtitle}>Unable to load products: {error}</Text></View>
  if (!product) return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.scrollContent}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to Shop" onPress={returnToShop} hitSlop={12} style={styles.backBtn}>
          <BackLinkLabel label="Shop" />
        </Pressable>
        <Text style={styles.title}>Product not found</Text>
        <Text style={styles.subtitle}>This product is not in our sample catalog.</Text>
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

          <Pressable accessibilityRole="button" accessibilityLabel="Back to Shop" onPress={returnToShop} hitSlop={12} style={styles.backBtn}>
            <BackLinkLabel label="Shop" />
          </Pressable>

          <View style={[styles.art, { backgroundColor: look.background }]}>
            <PackageArt imageUrl={product.imageUrl} label={look.label} bodyColor={look.bodyColor} width={171} height={130} lidHeight={30} labelSize={35} labelTop={32} subSize={16} subTop={84} />
          </View>

          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.subtitle}>{product.category} · {product.nutrition.servingSize} per serving</Text>

          <View style={styles.row}>
            <Text style={styles.price}>${product.price.toFixed(2)}</Text>
            <View style={[styles.dietChip, product.diet.includes('vegan') ? styles.veganChip : product.diet.includes('vegetarian') ? styles.vegChip : styles.unknownChip]}>
              <Text style={styles.dietChipText}>{dietLabel}</Text>
            </View>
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

          <Button title="Compare alternatives" variant="secondary" onPress={() => router.push(`/compare/${product.id}`)} />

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
              : 'Sample catalog · Live data not connected.'}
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
            title={`Add ${quantity} to cart · $${(product.price * quantity).toFixed(2)}`}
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
  backBtn: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingVertical: 4 },
  art: { height: 170, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.brandDark },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: -4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  price: { fontFamily: fonts.bold, fontSize: 28, color: colors.brandDark },
  dietChip: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  veganChip: { backgroundColor: colors.brand },
  vegChip: { backgroundColor: '#5a8a60' },
  unknownChip: { backgroundColor: colors.muted },
  dietChipText: { color: colors.surface, fontFamily: fonts.semibold, fontSize: 14 },
  matchBanner: { padding: 14, borderRadius: 12 },
  matchGreen: { backgroundColor: colors.brandSoft },
  matchAmber: { backgroundColor: '#f9edda' },
  matchBannerText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.brandDark },
  accordion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border },
  accordionLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  accordionCaret: { fontFamily: fonts.bold, fontSize: 20, color: colors.brand },
  accordionBody: { gap: 8, paddingBottom: 8 },
  bodyText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.muted },
  allergenText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: '#805827' },
  disclaimer: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center' },
  bottomBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingTop: 12,
    gap: 8,
  },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  qtyLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  addedNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, textAlign: 'center' },
})
