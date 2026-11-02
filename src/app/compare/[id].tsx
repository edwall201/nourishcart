import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import { dietaryStyles as ui } from '../../components/DietaryUI'
import QuantitySelector from '../../components/QuantitySelector'
import Screen from '../../components/Screen'
import { defaultNutrients, formatAmount, nutrients } from '../../data/nutrients'
import { useProducts } from '../../state/ProductsProvider'
import { useCart } from '../../state/cart'
import type { Product } from '../../types'
import { useProfile } from '../../state/profile'
import { colors, fonts } from '../../theme'

export default function Compare() {
  const { products, getProduct, loading, error } = useProducts()
  const { id } = useLocalSearchParams<{ id: string }>()
  const product = useMemo(() => getProduct(id), [getProduct, id])
  const alternatives = useMemo(() => products.filter((item) => item.id !== id), [products, id])
  const alternative = alternatives[0]
  const { profile } = useProfile()
  const { addToCart, itemCount } = useCart()
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [addedName, setAddedName] = useState<string | null>(null)
  const watched = profile.watchedNutrients ?? defaultNutrients
  const visibleNutrients = watched.length ? nutrients.filter(({ id: nutrientId }) => watched.includes(nutrientId)) : nutrients

  function addProduct(item: Product) {
    const quantity = quantities[item.id] ?? 1
    addToCart(item, quantity)
    setAddedName(`${quantity} × ${item.name}`)
  }

  function close() {
    if (router.canGoBack()) router.back()
    else router.replace(product ? `/product/${product.id}` : '/shop')
  }

  if (loading) return <View style={styles.status}><ActivityIndicator color={colors.brand} /></View>
  if (error) return <View style={styles.status}><Text style={ui.subtitle}>Unable to load products: {error}</Text></View>

  return <Screen>
    <Text style={ui.title}>Compare alternatives</Text>
    <Text style={ui.subtitle}>Compare price and nutrients per labeled serving. Serving sizes may differ.</Text>
    <Text style={ui.small}>Use − / + to choose how many items to buy. Nutrition stays per serving.</Text>
    {!product ? <><Text style={ui.title}>Product not found</Text><Text style={ui.label}>This product is not in the sample catalog.</Text></>
      : !alternative ? <Text style={ui.label}>No alternatives available yet.</Text>
        : <>
          <View style={styles.table}>
            <View style={[styles.row, styles.header]}>
              <Text style={styles.label}>Per serving</Text>
              {[product, alternative].map((item) => <View key={item.id} style={styles.column}>
                <View style={styles.productHeading}>
                  <Text style={styles.name}>{item.name}</Text>
                  <QuantitySelector compact value={quantities[item.id] ?? 1} productName={item.name}
                    onChange={(value) => setQuantities((current) => ({ ...current, [item.id]: value }))} />
                  <Pressable accessibilityRole="button" accessibilityLabel={`Add ${item.name} to cart`}
                    onPress={() => addProduct(item)} hitSlop={6}
                    style={({ pressed }) => [styles.add, pressed && { opacity: 0.75 }]}>
                    <Text style={styles.addLabel}>Add to cart</Text>
                  </Pressable>
                </View>
                <Text style={styles.meta}>{item.nutrition.servingSize}</Text>
              </View>)}
            </View>
            <View style={styles.row}><Text style={styles.label}>Price / item</Text><Text style={styles.value}>${product.price.toFixed(2)}</Text><Text style={styles.value}>${alternative.price.toFixed(2)}</Text></View>
            {visibleNutrients.map((nutrient) => <View key={nutrient.id} style={styles.row}>
              <Text style={styles.label}>{nutrient.label}</Text>
              {[product, alternative].map((item) => <Text key={item.id} style={styles.value}>
                {item.nutrition[nutrient.id] == null ? 'Unknown' : formatAmount(item.nutrition[nutrient.id]!, nutrient.unit)}
              </Text>)}
            </View>)}
          </View>
          {addedName && <Text accessibilityLiveRegion="polite" style={ui.label}>{addedName} added to your cart.</Text>}
          <Text style={ui.small}>Your selected nutrient highlights are shown. Missing values are Unknown, not zero. Sample catalog; live API alternatives are not connected.</Text>
        </>}
    <View style={ui.cta}>
      <Button title={`View cart (${itemCount})`} variant="secondary" onPress={() => router.replace('/cart')} />
      <Button title="Close comparison" onPress={close} />
    </View>
  </Screen>
}

const styles = StyleSheet.create({
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  productHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 6 },
  add: { minHeight: 28, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand, flexShrink: 0 },
  addLabel: { fontFamily: fonts.semibold, fontSize: 11, color: colors.surface },
  table: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 14, gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  header: { alignItems: 'flex-start', backgroundColor: colors.brandTint },
  column: { flex: 1, gap: 6 },
  name: { flexGrow: 1, flexShrink: 1, minWidth: 48, fontFamily: fonts.bold, fontSize: 13, color: colors.brandDark },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  label: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.brandDark },
  value: { flex: 1, fontFamily: fonts.semibold, fontSize: 12, color: colors.brandDark },
})
