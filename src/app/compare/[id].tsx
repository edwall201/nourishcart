import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import Screen from '../../components/Screen'
import { defaultNutrients, formatAmount, nutrients } from '../../data/nutrients'
import { loadComparison, type ComparisonItem } from '../../lib/productComparison'
import { useCart } from '../../state/cart'
import { useProfile } from '../../state/profile'
import { colors, fonts } from '../../theme'

// Stable preview prices for branded packages without a catalog price.
// Keep these display-only; cart pricing still requires an available product price.
function comparisonPrice(item: ComparisonItem) {
  if (item.product && item.product.priceAvailable !== false) return item.product.price
  let hash = 0
  for (const character of item.name) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0
  return (149 + (hash % 17) * 35) / 100
}

export default function Compare() {
  const { id, barcode } = useLocalSearchParams<{ id: string; barcode?: string }>()
  return <ComparisonContent key={`${id}:${barcode ?? ''}`} id={id} barcode={barcode} />
}

function ComparisonContent({ id, barcode }: { id: string; barcode?: string }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadComparison>> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [addedName, setAddedName] = useState<string | null>(null)
  const { profile } = useProfile()
  const { addToCart, itemCount } = useCart()
  const watched = profile.watchedNutrients ?? defaultNutrients
  const visibleNutrients = watched.length ? nutrients.filter(({ id: nutrientId }) => watched.includes(nutrientId)) : nutrients

  useEffect(() => {
    const controller = new AbortController()
    loadComparison(id, barcode, controller.signal).then((data) => {
      if (controller.signal.aborted) return
      setResult(data)
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load products.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [id, barcode, attempt])

  const compared = result ? (result.current.barcode ? [result.current, ...result.alternatives] : result.alternatives) : []
  const fields = [
    { label: 'Price / item', value: (item: ComparisonItem) => `$${comparisonPrice(item).toFixed(2)}` },
    { label: 'Serving size', value: (item: ComparisonItem) => item.nutrition?.servingSize ?? item.product?.nutrition.servingSize ?? 'Unknown' },
    ...visibleNutrients.map((nutrient) => ({ label: nutrient.label, value: (item: ComparisonItem) => {
      const value = (item.nutrition ?? item.product?.nutrition)?.[nutrient.id]
      return value == null ? 'Unknown' : formatAmount(value, nutrient.unit)
    } })),
  ]

  function addProduct(item: ComparisonItem) {
    if (!item.product || item.product.priceAvailable === false) return
    addToCart(item.product, 1)
    setAddedName(item.name)
  }

  function close() {
    if (router.canGoBack()) router.back()
    else router.replace('/shop')
  }

  return <Screen>
    <Text style={styles.title}>Compare alternatives</Text>
    <Text style={styles.body}>Compare nutrition across brands. Values are per labeled serving.</Text>
    {loading && <View style={styles.status} accessibilityLiveRegion="polite"><ActivityIndicator color={colors.brand} /><Text style={styles.body}>Finding related products…</Text></View>}
    {error && <View style={styles.status}><Text accessibilityRole="alert" style={styles.body}>{error}</Text><Button large title="Try again" onPress={() => { setLoading(true); setError(null); setAttempt((value) => value + 1) }} /></View>}
    {result && <>
      <Text style={styles.name}>Compare brands: {result.current.name}</Text>
      <Text style={styles.body}>Check serving sizes and preparation when comparing brands.</Text>
      <Text style={styles.name}>{compared.length} products · one comparison</Text>
      <Text style={styles.body}>Swipe sideways to see every product. Field names stay visible.</Text>
      {!result.alternatives.length && <Text style={styles.body}>No other packages found for this keyword.</Text>}
      <View style={styles.table}>
        <View style={styles.labels}>
          <View style={[styles.heading, styles.header]}><Text style={styles.name}>Product</Text></View>
          {fields.map((field, index) => <View key={field.label} style={[styles.cell, index % 2 === 0 && styles.striped]}><Text style={styles.label}>{field.label}</Text></View>)}
          <View style={styles.actions}><Text style={styles.label}>Details</Text></View>
        </View>
        <ScrollView horizontal style={styles.scroller} showsHorizontalScrollIndicator directionalLockEnabled>
          {compared.map((item, index) => <View key={item.key} style={styles.column}>
            <View style={[styles.heading, styles.header]}>
              <Text style={styles.badge}>{result?.current.barcode && index === 0 ? 'CURRENT' : `OPTION ${index + 1}`}</Text>
              <Text numberOfLines={4} style={styles.name}>{item.name}</Text>
            </View>
            {fields.map((field, rowIndex) => <View key={field.label} style={[styles.cell, rowIndex % 2 === 0 && styles.striped]}><Text style={styles.value}>{field.value(item)}</Text></View>)}
            <View style={styles.actions}>
              {item.barcode && item.productId && <Button title="View product" variant="secondary" onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.productId!, barcode: item.barcode! } })} />}
              {item.product && item.product.priceAvailable !== false && <Button title="Add to cart" onPress={() => addProduct(item)} />}
            </View>
          </View>)}
        </ScrollView>
      </View>
      <Text style={styles.body}>Nutrition is per labeled serving; serving sizes may differ. Unknown nutrition values are not zero.</Text>
    </>}
    {addedName && <Text accessibilityLiveRegion="polite" style={styles.body}>{addedName} added to your cart.</Text>}
    <Button title={`View cart (${itemCount})`} variant="secondary" onPress={() => router.replace('/cart')} />
    <Button large title="Close comparison" onPress={close} />
  </Screen>
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.brandDark },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.brandDark },
  status: { paddingVertical: 24, gap: 16 },
  table: { flexDirection: 'row', width: '100%', minWidth: 0, borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  labels: { width: 100, flexShrink: 0, borderRightWidth: 1, borderColor: colors.border },
  scroller: { flex: 1, minWidth: 0 },
  heading: { height: 168, padding: 12, gap: 6, borderBottomWidth: 1, borderColor: colors.border },
  header: { backgroundColor: colors.brandTint },
  column: { width: 168, borderRightWidth: 1, borderColor: colors.border },
  cell: { height: 64, padding: 10, justifyContent: 'center', borderBottomWidth: 1, borderColor: colors.border },
  striped: { backgroundColor: colors.background },
  actions: { minHeight: 144, padding: 10, gap: 8 },
  badge: { fontFamily: fonts.bold, fontSize: 11, color: colors.brand },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.brandDark },
  value: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.brandDark },
})
