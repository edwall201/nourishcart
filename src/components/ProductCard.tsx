import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import { useCart } from '../state/cart'
import { colors, fonts } from '../theme'
import type { Product } from '../types'
import PackageArt, { packageLook } from './PackageArt'

// Keep the Figma grid width while letting text determine the card's height.
export default function ProductCard({ product }: { product: Product }) {
  const look = packageLook(product)
  const { nutrition } = product
  const diet = product.diet.includes('vegan') ? 'Vegan' : product.diet.includes('vegetarian') ? 'Vegetarian' : null

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/product/${product.id}`)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
    >
      <View style={[styles.art, { backgroundColor: look.background }]}>
        <PackageArt
          imageUrl={product.imageUrl}
          label={look.label}
          bodyColor={look.bodyColor}
          width={72}
          height={77}
          lidHeight={17.6}
          labelSize={15.1}
          labelTop={25.6}
          subSize={6.6}
          subTop={52.8}
        />
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.meta}>
          {[diet, `${nutrition.servingSize} serving`].filter(Boolean).join(' · ')}
        </Text>
        <Text style={styles.protein}>
          {nutrition.proteinG === null ? 'Protein unknown' : `${nutrition.proteinG} g protein`}
        </Text>
        <Text style={styles.carbs}>
          {nutrition.carbsG === null ? 'Carbs unknown' : `${nutrition.carbsG} g carbs`}
        </Text>

        <View style={styles.footer}>
          <View style={styles.pricing}>
            <Text style={styles.price}>{product.priceAvailable === false ? 'Price unknown' : `$${product.price.toFixed(2)}`}</Text>
            {product.priceSource === 'demo' && <Text style={styles.demoPrice}>Demo / 100 g</Text>}
          </View>
          {product.priceAvailable !== false && <AddButton product={product} />}
        </View>
      </View>
    </Pressable>
  )
}

const CHECK_DURATION_MS = 900

// "+" button: adds one item, pops, and shows ✓ briefly (each tap restarts the ✓ timer).
function AddButton({ product }: { product: Product }) {
  const { addToCart } = useCart()
  const [added, setAdded] = useState(false)
  const [scale] = useState(() => new Animated.Value(1))
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(resetTimer.current), [])

  function handlePress() {
    addToCart(product)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})

    scale.setValue(0.8)
    Animated.spring(scale, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }).start()

    setAdded(true)
    clearTimeout(resetTimer.current)
    resetTimer.current = setTimeout(() => setAdded(false), CHECK_DURATION_MS)
  }

  return (
    <Animated.View style={[styles.addContainer, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={added ? `${product.name} added to cart` : `Add ${product.name} to cart`}
        onPress={handlePress}
        style={({ pressed }) => [styles.add, pressed && { opacity: 0.8 }]}
      >
        <Ionicons name={added ? 'checkmark' : 'add'} size={24} color={colors.surface} />
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  demoPrice: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted },
  card: {
    flex: 1,
    minHeight: 268,
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.brandSoft,
    backgroundColor: colors.surface,
  },
  art: {
    height: 110,
    borderRadius: 16,
    alignItems: 'center',
    paddingTop: 17.6,
  },
  info: {
    flexGrow: 1,
    paddingHorizontal: 4,
  },
  name: {
    marginTop: 11,
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.brandDark,
  },
  meta: {
    marginTop: 7,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  protein: {
    marginTop: 12,
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.brand,
  },
  carbs: {
    marginTop: 5,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 12,
    marginBottom: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pricing: {
    flex: 1,
    minWidth: 0,
  },
  price: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.brandDark,
  },
  addContainer: {
    flexShrink: 0,
  },
  add: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
