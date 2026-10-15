import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import CartButton from '../../components/CartButton'
import Chip from '../../components/Chip'
import ProductCard from '../../components/ProductCard'
import { products } from '../../data/products'
import { colors, fonts } from '../../theme'

const categories = ['All foods', 'Plant proteins', 'Pantry'] as const
type Category = (typeof categories)[number]

// Figma 03 Shop. Owner: Keying — search/filter/sort logic still to be built out
// (05 Filtered results, 15 Empty filter results).
export default function Shop() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('All foods')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(
      (p) =>
        (category === 'All foods' || p.category === category) &&
        (q === '' || p.name.toLowerCase().includes(q)),
    )
  }, [query, category])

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

        <View style={styles.categories}>
          {categories.map((c) => (
            <Chip key={c} label={c} selected={c === category} onPress={() => setCategory(c)} />
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore your groceries</Text>
          <Chip label="Filters" onPress={() => router.push('/filters')} />
        </View>
        <Text style={styles.applied}>Vegan preference applied</Text>

        {rows.length === 0 ? (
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
    justifyContent: 'space-between',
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
