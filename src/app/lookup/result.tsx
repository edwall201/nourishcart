import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { Text, StyleSheet } from 'react-native'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import ProductCard from '../../components/ProductCard'
import Screen from '../../components/Screen'
import { products } from '../../data/products'
import { normalizeBarcode } from '../../lib/barcode'
import { colors, fonts, fontSize } from '../../theme'

export default function LookupResult() {
  const { barcode: raw } = useLocalSearchParams<{ barcode?: string | string[] }>()
  const barcode = typeof raw === 'string' ? normalizeBarcode(raw) : null
  const product = barcode ? products.find(item => item.upc && normalizeBarcode(item.upc) === barcode) : undefined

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
  note: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22, color: colors.muted },
})
