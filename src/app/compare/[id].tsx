import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import QuantitySelector from '../../components/QuantitySelector'
import Screen from '../../components/Screen'
import { defaultNutrients, formatAmount, nutrients } from '../../data/nutrients'
import { loadComparison, type ComparisonItem } from '../../lib/productComparison'
import { useCart } from '../../state/cart'
import { useProfile } from '../../state/profile'
import { colors, fonts } from '../../theme'

export default function Compare() {
  const { id, barcode } = useLocalSearchParams<{ id: string; barcode?: string }>()
  return <ComparisonContent key={`${id}:${barcode ?? ''}`} id={id} barcode={barcode} />
}

function ComparisonContent({ id, barcode }: { id: string; barcode?: string }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadComparison>> | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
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
      setSelectedKey(data.alternatives[0]?.key ?? null)
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load products.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [id, barcode, attempt])

  const alternative = result?.alternatives.find((item) => item.key === selectedKey)
  const compared = result && alternative ? [result.current, alternative] : []

  function addProduct(item: ComparisonItem) {
    if (!item.product) return
    const quantity = quantities[item.key] ?? 1
    addToCart(item.product, quantity)
    setAddedName(`${quantity} × ${item.name}`)
  }

  function close() {
    if (router.canGoBack()) router.back()
    else router.replace('/shop')
  }

  return <Screen>
    <Text style={styles.title}>Compare alternatives</Text>
    <Text style={styles.body}>Compare package names, barcodes, prices and nutrients per labeled serving. Serving sizes may differ.</Text>
    {loading && <View style={styles.status} accessibilityLiveRegion="polite"><ActivityIndicator color={colors.brand} /><Text style={styles.body}>Finding related products…</Text></View>}
    {error && <View style={styles.status}><Text accessibilityRole="alert" style={styles.body}>{error}</Text><Button large title="Try again" onPress={() => { setLoading(true); setError(null); setAttempt((value) => value + 1) }} /></View>}
    {result && <>
      <Text style={styles.name}>Current product: {result.current.name}</Text>
      <Text style={styles.body}>Search keyword: {result.query}</Text>
      <Text style={styles.body}>These packages share a search keyword. They may contain different foods or brands; check the package before choosing.</Text>
      {!result.alternatives.length ? <Text style={styles.body}>No other packages found for this keyword.</Text> : <>
        <Text style={styles.name}>Choose a product to compare ({result.alternatives.length})</Text>
        <ScrollView horizontal contentContainerStyle={styles.choices} showsHorizontalScrollIndicator>
          {result.alternatives.map((item) => <Pressable key={item.key} accessibilityRole="button"
            accessibilityState={{ selected: selectedKey === item.key }}
            onPress={() => { setSelectedKey(item.key); setAddedName(null) }}
            style={({ pressed }) => [styles.choice, selectedKey === item.key && styles.selected, pressed && { opacity: 0.75 }]}>
            <Text style={styles.name}>{selectedKey === item.key ? '✓ ' : ''}{item.name}</Text>
            <Text style={styles.body}>Barcode: {item.barcode}</Text>
          </Pressable>)}
        </ScrollView>
        <ScrollView horizontal>
          <View style={styles.table}>
            <View style={[styles.row, styles.header]}>
              <Text style={styles.label}>Product</Text>
              {compared.map((item, index) => <View key={item.key} style={styles.column}>
                <Text style={styles.body}>{index === 0 ? 'Current product' : 'Alternative'}</Text>
                <Text style={styles.name}>{item.name}</Text>
                {item.barcode && <Button title="View product" variant="secondary" onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.productId!, barcode: item.barcode! } })} />}
                {item.product && <>
                  <QuantitySelector value={quantities[item.key] ?? 1} productName={item.name}
                    onChange={(value) => setQuantities((current) => ({ ...current, [item.key]: value }))} />
                  <Button title="Add to cart" onPress={() => addProduct(item)} />
                </>}
              </View>)}
            </View>
            <View style={styles.row}><Text style={styles.label}>Barcode</Text>{compared.map((item) => <Text key={item.key} style={styles.value}>{item.barcode ?? item.product?.upc ?? 'Unknown'}</Text>)}</View>
            <View style={styles.row}><Text style={styles.label}>Price / item</Text>{compared.map((item) => <Text key={item.key} style={styles.value}>{item.product ? `$${item.product.price.toFixed(2)}` : 'Unknown'}</Text>)}</View>
            <View style={styles.row}><Text style={styles.label}>Serving size</Text>{compared.map((item) => <Text key={item.key} style={styles.value}>{item.product?.nutrition.servingSize ?? 'Unknown'}</Text>)}</View>
            {visibleNutrients.map((nutrient) => <View key={nutrient.id} style={styles.row}>
              <Text style={styles.label}>{nutrient.label}</Text>
              {compared.map((item) => <Text key={item.key} style={styles.value}>
                {item.product?.nutrition[nutrient.id] == null ? 'Unknown' : formatAmount(item.product.nutrition[nutrient.id]!, nutrient.unit)}
              </Text>)}
            </View>)}
          </View>
        </ScrollView>
        <Text style={styles.body}>Swipe the table sideways to see both products. Quantities affect purchases only; nutrition stays per serving.</Text>
        <Text style={styles.body}>Package prices and nutrition are not available in the barcode catalog. Unknown values are not zero. Packages without a price cannot be added to the cart.</Text>
      </>}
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
  choices: { gap: 12, paddingBottom: 12 },
  choice: { width: 260, minHeight: 80, padding: 16, gap: 8, borderWidth: 2, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface },
  selected: { borderColor: colors.brand, backgroundColor: colors.brandTint },
  table: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  header: { alignItems: 'flex-start', backgroundColor: colors.brandTint },
  column: { width: 220, gap: 12 },
  label: { width: 120, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.brandDark },
  value: { width: 220, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.brandDark },
})
