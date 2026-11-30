import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import CartButton from '../../components/CartButton'
import Chip from '../../components/Chip'
import ProductCard from '../../components/ProductCard'
import Button from '../../components/Button'
import { loadCatalog } from '../../lib/catalog'
import { matchesProductSearch } from '../../lib/productSearch'
import type { Product } from '../../types'
import { colors, fonts } from '../../theme'


// Load the same catalog used by product details and barcode comparison.
export default function Shop() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    loadCatalog(controller.signal).then((items) => { if (!controller.signal.aborted) setProducts(items) }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load products. Please try again.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [attempt])
  const categories = ['All foods', ...new Set(products.map((item) => item.category))]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('All foods')

  const visible = useMemo(() => {
    return products.filter(
      (p) =>
        (category === 'All foods' || p.category === category) &&
        matchesProductSearch(p.name, query),
    )
  }, [query, category, products])

  const rows: (typeof products)[] = []
  for (let i = 0; i < visible.length; i += 2) rows.push(visible.slice(i, i + 2))

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>NourishCart</Text>
            <Text style={styles.deliverTo}>Deliver to: choose an address</Text>
          </View>
          <View style={styles.cartButton}>
            <CartButton />
          </View>
        </View>

        <TextInput
          style={styles.search}
          placeholder="Search groceries"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />

        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>A better fit for your basket</Text>
          <Text style={styles.bannerSubtitle}>Shop around your dietary preferences.</Text>
          <Text style={styles.bannerTags}>Vegan choices · Clear nutrition</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {categories.map((c) => (
            <Chip key={c} label={c} selected={c === category} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore your groceries</Text>
          <Chip label="Filters" onPress={() => router.push('/filters')} />
        </View>
        <Text style={styles.applied}>Browse the product catalog</Text>

        {loading ? <ActivityIndicator accessibilityLabel="Loading products" color={colors.brand} /> : error ? <View>
          <Text style={styles.empty}>{error}</Text>
          <Button title="Try again" onPress={() => { setError(null); setLoading(true); setAttempt((value) => value + 1) }} />
        </View> : rows.length === 0 ? (
          <Text style={styles.empty}>No products match your search.</Text>
        ) : (
          rows.map((row) => (
            <View key={row[0].id} style={styles.row}>
              {row.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
              {row.length === 1 && <View style={styles.rowSpacer} />}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 1,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  brand: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.brand,
  },
  deliverTo: {
    marginTop: 12,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  cartButton: {
    marginTop: 3,
  },
  search: {
    marginTop: 22,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.brandSoft,
    backgroundColor: colors.surface,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.brandDark,
  },
  banner: {
    marginTop: 19,
    height: 122,
    paddingHorizontal: 18,
    paddingTop: 15,
    borderRadius: 20,
    backgroundColor: colors.brand,
  },
  bannerTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.surface,
  },
  bannerSubtitle: {
    marginTop: 11,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.brandTint,
  },
  bannerTags: {
    marginTop: 17,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.surface,
  },
  categories: {
    marginTop: 20,
    flexDirection: 'row',
    gap: 12,
  },
  sectionHeader: {
    marginTop: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.brandDark,
  },
  applied: {
    marginTop: 6,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  row: {
    marginTop: 17,
    flexDirection: 'row',
    gap: 14,
  },
  rowSpacer: {
    flex: 1,
  },
  empty: {
    marginTop: 24,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },
})
