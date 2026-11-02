import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import { dietaryStyles as ui, InfoCard } from '../../components/DietaryUI'
import NutritionOverview from '../../components/NutritionOverview'
import PackageArt, { packageLook } from '../../components/PackageArt'
import QuantitySelector from '../../components/QuantitySelector'
import Screen from '../../components/Screen'
import SwipeToShop, { returnToShop } from '../../components/SwipeToShop'
import { useProducts } from '../../state/ProductsProvider'
import { matchesProfile } from '../../lib/match'
import { profileExplanation } from '../../lib/profileExplanation'
import { useCart } from '../../state/cart'
import { useProfile } from '../../state/profile'
import { colors, fonts } from '../../theme'

export default function ProductDetail() {
  const { getProduct, loading, error } = useProducts()
  const { id } = useLocalSearchParams<{ id: string }>()
  const product = useMemo(() => getProduct(id), [getProduct, id])
  const { profile } = useProfile()
  const { addToCart, itemCount } = useCart()
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [addedQuantity, setAddedQuantity] = useState(0)
  const [addedId, setAddedId] = useState<string | null>(null)
  if (loading) return <View style={styles.status}><ActivityIndicator color={colors.brand} /></View>
  if (error) return <View style={styles.status}><Text style={ui.subtitle}>Unable to load products: {error}</Text></View>
  if (!product) return <Screen back={{ label: 'Shop', href: '/shop' }}>
    <Text style={ui.title}>Product not found</Text>
    <Text style={ui.subtitle}>This product is not in our sample catalog.</Text>
    <Button title="Browse groceries" onPress={() => router.replace('/shop')} />
  </Screen>

  const look = packageLook(product)
  const matching = matchesProfile(product, profile)
  const hasCriteria = profile.preference !== 'none' || profile.avoidIngredients.length > 0
  const added = addedId === product.id
  const quantity = quantities[product.id] ?? 1

  return <SwipeToShop><Screen>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to Shop" onPress={returnToShop} hitSlop={12} style={styles.back}>
      <Text style={styles.link}>‹ Shop</Text>
    </Pressable>
    <View style={[styles.art, { backgroundColor: look.background }]}>
      <PackageArt imageUrl={product.imageUrl} label={look.label} bodyColor={look.bodyColor} width={171} height={130} lidHeight={30} labelSize={35} labelTop={32} subSize={16} subTop={84} />
    </View>
    <Text style={styles.title}>{product.name}</Text>
    <Text style={ui.subtitle}>{product.category} · {product.nutrition.servingSize} serving</Text>
    <View style={ui.row}>
      <Text style={styles.price}>${product.price.toFixed(2)}</Text>
      <View style={styles.badge}><Text style={styles.badgeLabel}>{product.diet.includes('vegan') ? 'Vegan' : product.diet.includes('vegetarian') ? 'Vegetarian' : 'Diet unknown'}</Text></View>
    </View>
    <InfoCard title={!hasCriteria ? 'Explore your nutrition preferences' : matching ? 'Fits your dietary preferences' : 'Review your dietary preferences'}>
      Nutrient highlights reflect your selections. Daily targets are set by you.
    </InfoCard>
    <View style={styles.reasons}>{profileExplanation(product, profile).map((reason) => <Text key={reason} style={ui.small}>{reason}</Text>)}</View>
    <NutritionOverview key={product.id} nutrition={product.nutrition} profile={profile}
      onEdit={() => router.push({ pathname: '/onboarding', params: { edit: 'true', returnProductId: product.id } })} />
    <Text style={ui.small}>{product.source === 'spoonacular'
      ? 'Source: Spoonacular ingredient snapshot. Nutrition and demo price per 100 g; preparation can change values.'
      : 'Sample catalog with demonstration nutrition and prices.'}</Text>
    <Text style={[ui.small, styles.ingredients]}>Ingredients: {product.ingredients ? `${product.ingredients.join(', ')}.` : 'Unknown. Check the package label.'}</Text>
    {product.allergenNote && <Text style={styles.allergen}>{product.allergenNote}</Text>}
    <View style={ui.cta}>
      <Button title="Compare alternatives" variant="secondary" onPress={() => router.push(`/compare/${product.id}`)} />
      <View style={ui.row}>
        <Text style={ui.label}>Quantity to buy</Text>
        <QuantitySelector value={quantity} productName={product.name}
          onChange={(value) => setQuantities((current) => ({ ...current, [product.id]: value }))} />
      </View>
      <Button title={`Add ${quantity} to cart · $${(product.price * quantity).toFixed(2)}`} onPress={() => { addToCart(product, quantity); setAddedId(product.id); setAddedQuantity(quantity) }} />
      {added && <Text accessibilityLiveRegion="polite" style={ui.small}>{addedQuantity} {addedQuantity === 1 ? 'item' : 'items'} added to your cart.</Text>}
      <Button title={`View cart (${itemCount})`} variant="secondary" onPress={() => router.push('/cart')} />
    </View>
  </Screen></SwipeToShop>
}

const styles = StyleSheet.create({
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  back: { alignSelf: 'flex-start' },
  link: { color: colors.brand, fontFamily: fonts.bold, fontSize: 14 },
  art: { marginTop: 8, height: 185, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.brandDark },
  price: { fontFamily: fonts.bold, fontSize: 28, color: colors.brandDark },
  badge: { backgroundColor: colors.brand, borderRadius: 18, paddingHorizontal: 30, paddingVertical: 10 },
  badgeLabel: { color: colors.surface, fontFamily: fonts.regular, fontSize: 12 },
  reasons: { gap: 5 },
  ingredients: { marginTop: 8 },
  allergen: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: '#805827' },
})
