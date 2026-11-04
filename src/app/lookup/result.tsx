import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, StyleSheet } from 'react-native'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import ProductCard from '../../components/ProductCard'
import Screen from '../../components/Screen'
import { useProducts } from '../../state/ProductsProvider'
import { normalizeBarcode } from '../../lib/barcode'
import { lookupBarcode, type BarcodeMatch } from '../../lib/barcodeLookup'
import { supabase } from '../../lib/supabase'
import { colors, fonts, fontSize } from '../../theme'

export default function LookupResult() {
  const { getProduct, loading: productsLoading, error: productsError, reload } = useProducts()
  const { barcode: raw } = useLocalSearchParams<{ barcode?: string | string[] }>()
  const barcode = typeof raw === 'string' ? normalizeBarcode(raw) : null
  const [attempt, setAttempt] = useState(0)
  const [lookup, setLookup] = useState<{
    barcode: string | null; attempt: number; match: BarcodeMatch | null; error: string | null
  }>({ barcode: null, attempt: -1, match: null, error: null })

  useEffect(() => {
    if (!barcode) return
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15_000)
    lookupBarcode(supabase, barcode, controller.signal).then(match => {
      if (active) setLookup({ barcode, attempt, match, error: null })
    }).catch(() => {
      if (active) setLookup({ barcode, attempt, match: null, error: 'Unable to look up this barcode. Check your connection and try again.' })
    }).finally(() => clearTimeout(timeout))
    return () => { active = false; clearTimeout(timeout); controller.abort() }
  }, [barcode, attempt])

  if (!barcode) {
    return (
      <Screen back={{ label: 'Scan', href: '/scan' }}>
        <LookupMessage title="No valid barcode">Scan a product or enter its barcode to look it up.</LookupMessage>
        <Button title="Enter barcode manually" onPress={() => router.replace('/lookup/manual')} />
      </Screen>
    )
  }
  if (lookup.attempt !== attempt || lookup.barcode !== barcode) {
    return <Screen back={{ label: 'Scan', href: '/scan' }}><ActivityIndicator color={colors.brand} /><Text style={styles.note}>Looking up barcode…</Text></Screen>
  }
  if (lookup.error) {
    return (
      <Screen back={{ label: 'Scan', href: '/scan' }}>
        <LookupMessage title="Lookup unavailable">{lookup.error}</LookupMessage>
        <Button title="Try again" onPress={() => setAttempt(value => value + 1)} />
        <Button title="Enter barcode manually" variant="secondary" onPress={() => router.replace('/lookup/manual')} />
      </Screen>
    )
  }
  if (!lookup.match) return <Redirect href={{ pathname: '/lookup/not-found', params: { barcode } }} />
  const product = getProduct(lookup.match.product_id)

  return (
    <Screen back={{ label: 'Scan', href: '/scan' }}>
      <LookupMessage title="Barcode found">{lookup.match.package_name} — barcode {barcode}.</LookupMessage>
      <Text style={styles.note}>This saved package candidate is linked to {lookup.match.source_query}. The match has not been verified. Nutrition, dietary tags, and demonstration prices below describe the generic catalog food; check the package label for this product.</Text>
      {productsLoading ? <ActivityIndicator color={colors.brand} /> : productsError ? (
        <>
          <LookupMessage title="Catalog unavailable">The barcode was found, but the linked food could not be loaded.</LookupMessage>
          <Button title="Retry loading food" onPress={() => { void reload() }} />
        </>
      ) : product ? (
        <>
          <ProductCard product={product} />
          <Button title="View related food" onPress={() => router.push(`/product/${product.id}`)} />
        </>
      ) : <LookupMessage title="Food not available in Shop">The barcode is saved, but its linked food has not been published in the shopping catalog yet.</LookupMessage>}
      <Button title="Scan another product" variant="secondary" onPress={() => router.dismissTo('/scan')} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22, color: colors.muted },
})
