import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useMemo } from 'react'
import { ActivityIndicator, Text, StyleSheet, View } from 'react-native'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import ProductCard from '../../components/ProductCard'
import Screen from '../../components/Screen'
import { useProducts } from '../../state/ProductsProvider'
import { normalizeBarcode } from '../../lib/barcode'
import { colors, fonts, fontSize } from '../../theme'

export default function LookupResult() {
  const { products, loading, error } = useProducts()
  const { barcode: raw } = useLocalSearchParams<{ barcode?: string | string[] }>()
  const barcode = typeof raw === 'string' ? normalizeBarcode(raw) : null
  const product = useMemo(
    () => barcode ? products.find(item => item.upc && normalizeBarcode(item.upc) === barcode) : undefined,
    [products, barcode],
  )

  if (loading) return <View style={styles.status}><ActivityIndicator color={colors.brand} /></View>
  if (error) return <View style={styles.status}><Text style={styles.note}>Unable to load products: {error}</Text></View>

  if (!barcode) {
    return (
      <Screen back={{ label: 'Scan', href: '/scan' }}>
        <LookupMessage title="No valid barcode">Scan a product or enter its barcode to look it up.</LookupMessage>
        <Button title="Enter barcode manually" onPress={() => router.replace('/lookup/manual')} />
      </Screen>
    )
  }
  if (!product) return <Redirect href={{ pathname: '/lookup/not-found', params: { barcode } }} />

  return (
    <Screen back={{ label: 'Scan', href: '/scan' }}>
      <LookupMessage title="Product found">Barcode {barcode} matches a product in our demonstration catalog.</LookupMessage>
      <ProductCard product={product} />
      <Text style={styles.note}>Sample catalog data and demonstration prices. Live product lookup is not connected yet.</Text>
      <Button title="View product details" onPress={() => router.push(`/product/${product.id}`)} />
      <Button title="Scan another product" variant="secondary" onPress={() => router.dismissTo('/scan')} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  note: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22, color: colors.muted },
})
