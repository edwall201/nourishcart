import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Button from '../../components/Button'
import CartButton from '../../components/CartButton'
import Chip from '../../components/Chip'
import ProductCard from '../../components/ProductCard'
import { useProducts } from '../../state/ProductsProvider'
import { describeProfile, matchesProfile } from '../../lib/match'
import { defaultFilters, useFilters } from '../../state/filters'
import { matchesProductSearch } from '../../lib/productSearch'
import { colors, fonts } from '../../theme'



export default function Shop() {
  const { products, loading, error, reload } = useProducts()
  const { filters, setFilters } = useFilters()
  const categories = ['All foods', ...new Set(products.filter((item) => !item.upc && !item.catalogId).map((item) => item.category))]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('All foods')

  const visible = useMemo(() => {
    const results = products.filter(
      (product) =>
        !product.upc && !product.catalogId &&
        (category === 'All foods' || product.category === category) &&
        matchesProductSearch(product.name, query) &&
        matchesProfile(product, filters),
    )
    if (filters.sort === 'price-ascending') results.sort((first, second) => first.price - second.price)
    if (filters.sort === 'price-descending') results.sort((first, second) => second.price - first.price)
    if (filters.sort === 'name') results.sort((first, second) => first.name.localeCompare(second.name))
    return results
  }, [products, query, category, filters])

  const sortLabels = {
    recommended: '',
    'price-ascending': 'Price: low to high',
    'price-descending': 'Price: high to low',
    name: 'Name: A to Z',
  }
  const summary = [
    filters.preference !== 'none' || filters.minProteinG !== null || filters.maxCarbsG !== null
      ? describeProfile(filters)
      : '',
    filters.avoidIngredients.length > 0 ? `Avoid: ${filters.avoidIngredients.join(', ')}` : '',
    sortLabels[filters.sort],
  ].filter(Boolean).join(' · ') || 'No filters set'

  function clearAll() {
    setFilters(defaultFilters)
    setQuery('')
    setCategory('All foods')
  }

  const rows: (typeof products)[] = []
  for (let i = 0; i < visible.length; i += 2) rows.push(visible.slice(i, i + 2))

  if (loading) return <SafeAreaView style={[styles.safeArea, styles.status]} edges={['top']}>
    <ActivityIndicator color={colors.brand} />
  </SafeAreaView>
  if (error) return <SafeAreaView style={[styles.safeArea, styles.status]} edges={['top']}>
    <Text style={styles.empty}>Unable to load products: {error}</Text>
    <Button title="Try again" onPress={() => { void reload() }} />
  </SafeAreaView>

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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll} contentContainerStyle={styles.categories}>
          {categories.map((c) => (
            <Chip key={c} label={c} selected={c === category} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore your groceries</Text>
          <Chip label="Filters" onPress={() => router.push('/filters')} />
        </View>
        <Text style={styles.applied}>{summary}</Text>
        <Text style={styles.applied}>{visible.length} {visible.length === 1 ? 'product' : 'products'}</Text>

        {rows.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.empty}>No products match your search and filters.</Text>
            <Chip label="Clear all" onPress={clearAll} />
          </View>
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
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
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
  categoryScroll: {
    marginTop: 20,
  },
  categories: {
    flexDirection: 'row',
    gap: 10,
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
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },
  emptyState: {
    marginTop: 24,
    alignItems: 'flex-start',
    gap: 16,
  },
})
