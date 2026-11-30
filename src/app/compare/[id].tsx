import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Button from '../../components/Button'
import QuantitySelector from '../../components/QuantitySelector'
import Screen from '../../components/Screen'
import { defaultNutrients, formatAmount, nutrients } from '../../data/nutrients'
import { loadComparison, type ComparisonItem } from '../../lib/productComparison'
import { matchesProfile } from '../../lib/match'
import { useCart } from '../../state/cart'
import { useProfile } from '../../state/profile'
import { useScreenOrientation } from '../../hooks/useScreenOrientation'
import { useRotationAllowed } from '../../state/rotation'
import { colors, fonts } from '../../theme'

export default function Compare() {
  const { id, barcode } = useLocalSearchParams<{ id: string; barcode?: string }>()
  return <ComparisonContent key={`${id}:${barcode ?? ''}`} id={id} barcode={barcode} />
}

function ComparisonContent({ id, barcode }: { id: string; barcode?: string }) {
  const rotationAllowed = useRotationAllowed()
  const [, rotationError] = useScreenOrientation(rotationAllowed)
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const columnWidth = Math.max(140, Math.min(240, (Math.min(1000, width - insets.left - insets.right - 64) - 48 - 2 - 20 - 24 - 84) / 2))
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadComparison>> | null>(null)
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
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load products.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [id, barcode, attempt])

  const alternatives = result?.alternatives ?? []
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const selectedAlt = alternatives.find((a) => a.key === selectedKey) ?? alternatives[0] ?? null

  const hasActiveProfile = profile.preference !== 'none' || profile.minProteinG !== null || profile.maxCarbsG !== null || profile.avoidIngredients.length > 0

  function recommendedKey(): string | null {
    if (!result || !selectedAlt) return null
    const pair = [result.current, selectedAlt]
    // Prefer profile-matching if preferences are active and exactly one wins
    if (hasActiveProfile) {
      const matches = pair.filter((item) => item.product && matchesProfile(item.product, profile))
      if (matches.length === 1) return matches[0].key
    }
    // Fallback: cheaper price
    const [a, b] = pair
    if (a.product?.priceAvailable && b.product?.priceAvailable) {
      if (a.product.price < b.product.price) return a.key
      if (b.product.price < a.product.price) return b.key
    }
    // Fallback: more protein
    const aProtein = a.product?.nutrition.proteinG ?? -1
    const bProtein = b.product?.nutrition.proteinG ?? -1
    if (aProtein > bProtein) return a.key
    if (bProtein > aProtein) return b.key
    return null
  }
  const recKey = recommendedKey()

  function addProduct(item: ComparisonItem) {
    if (!item.product || item.product.priceAvailable === false) return
    const quantity = quantities[item.key] ?? 1
    addToCart(item.product, quantity)
    setAddedName(`${quantity} × ${item.name}`)
  }

  function close() {
    if (router.canDismiss()) router.dismiss()
    else if (router.canGoBack()) router.back()
    else router.replace('/shop')
  }

  return <Screen contentStyle={[styles.comparisonContent, { width: Math.max(0, width - insets.left - insets.right - 64) }]} header={
    <View style={styles.toolbar}>
      <Text accessibilityRole="header" style={styles.title}>Compare alternatives</Text>
      <Button title="Close comparison" variant="secondary" onPress={close} />
    </View>
  }>
    {rotationError && <Text accessibilityRole="alert" style={styles.body}>{rotationError}</Text>}
    {loading && <View style={styles.status} accessibilityLiveRegion="polite"><ActivityIndicator color={colors.brand} /><Text style={styles.body}>Finding related products…</Text></View>}
    {error && <View style={styles.status}><Text accessibilityRole="alert" style={styles.body}>{error}</Text><Button large title="Try again" onPress={() => { setLoading(true); setError(null); setAttempt((value) => value + 1) }} /></View>}
    {result && <>
      {alternatives.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }} contentContainerStyle={styles.choices}>
          {alternatives.map((item) => {
            const isSelected = item.key === (selectedAlt?.key ?? null)
            return (
              <View key={item.key} style={[styles.choice, isSelected && styles.selected]}>
                <Text style={styles.productName} onPress={() => setSelectedKey(item.key)}>{item.name}</Text>
              </View>
            )
          })}
        </ScrollView>
      )}
      {selectedAlt ? (
        <ScrollView horizontal>
          <View style={styles.table}>
            <View style={[styles.row, styles.header]}>
              <Text style={styles.label} />
              {[result.current, selectedAlt].map((item) => (
                <View key={item.key} style={[styles.column, { width: columnWidth }]}>
                  <Text style={styles.productName}>{item.name}</Text>
                  {recKey === item.key && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>✓ Recommended</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
            <View style={[styles.row, styles.purchaseRow]}>
              <Text style={styles.label}>Quantity</Text>
              {[result.current, selectedAlt].map((item) => (
                <View key={item.key} style={[styles.column, { width: columnWidth }]}>
                  {item.product && <QuantitySelector compact fullWidth value={quantities[item.key] ?? 1} productName={item.name}
                    onChange={(value) => setQuantities((current) => ({ ...current, [item.key]: value }))} />}
                </View>
              ))}
            </View>
            <View style={[styles.row, styles.purchaseRow]}>
              <View style={{ width: 84 }} />
              {[result.current, selectedAlt].map((item) => (
                <View key={item.key} style={[styles.column, { width: columnWidth }]}>
                  {item.product && <Button compact title="Add to cart" disabled={item.product.priceAvailable === false} onPress={() => addProduct(item)} />}
                  {item.barcode && <Button compact title="View product" variant="secondary" onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.productId!, barcode: item.barcode! } })} />}
                </View>
              ))}
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Price / item</Text>
              {[result.current, selectedAlt].map((item) => (
                <Text key={item.key} style={[styles.value, { width: columnWidth }]}>
                  {item.product && item.product.priceAvailable !== false ? `$${item.product.price.toFixed(2)}` : 'Unknown'}
                </Text>
              ))}
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Serving size</Text>
              {[result.current, selectedAlt].map((item) => (
                <Text key={item.key} style={[styles.value, { width: columnWidth }]}>{item.product?.nutrition.servingSize ?? 'Unknown'}</Text>
              ))}
            </View>
            {visibleNutrients.map((nutrient) => (
              <View key={nutrient.id} style={styles.row}>
                <Text style={styles.label}>{nutrient.label}</Text>
                {[result.current, selectedAlt].map((item) => (
                  <Text key={item.key} style={[styles.value, { width: columnWidth }]}>
                    {item.product?.nutrition[nutrient.id] == null ? 'Unknown' : formatAmount(item.product.nutrition[nutrient.id]!, nutrient.unit)}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <Text style={styles.body}>No alternatives found for this product.</Text>
      )}
    </>}
    {addedName && <Text accessibilityLiveRegion="polite" style={styles.body}>{addedName} added to your cart.</Text>}
    <Button title={`View cart (${itemCount})`} variant="secondary" onPress={() => router.replace('/cart')} />
  </Screen>
}

const styles = StyleSheet.create({
  comparisonContent: { width: '100%', maxWidth: 1000, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 32, marginHorizontal: 0 },
  toolbar: { width: '100%', maxWidth: 1000, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.brandDark },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.brandDark },
  productName: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.brandDark },
  badge: { marginTop: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: colors.brand },
  badgeText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.surface },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.brandDark },
  status: { paddingVertical: 24, gap: 16 },
  choices: { gap: 12, paddingBottom: 12 },
  choice: { width: 260, minHeight: 52, padding: 16, gap: 8, borderWidth: 2, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface },
  selected: { borderColor: colors.brand, backgroundColor: colors.brandTint },
  table: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  purchaseRow: { backgroundColor: colors.brandTint },
  header: { alignItems: 'flex-start', backgroundColor: colors.brandTint },
  column: { width: 220, gap: 6 },
  label: { width: 84, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.brandDark },
  value: { width: 220, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.brandDark },
})
