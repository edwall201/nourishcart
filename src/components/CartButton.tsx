import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text } from 'react-native'
import { useCart } from '../state/cart'
import { colors, fonts } from '../theme'

// "Cart 2" button at the top right of the Shop header (Figma 03 / 05): 60 × 42, 12 pt corners.
// Pops briefly whenever the item count goes up.
export default function CartButton() {
  const { itemCount } = useCart()
  const [scale] = useState(() => new Animated.Value(1))
  const previousCount = useRef(itemCount)

  useEffect(() => {
    if (itemCount > previousCount.current) {
      scale.setValue(1)
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.18,
          duration: 120,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(scale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
      ]).start()
    }
    previousCount.current = itemCount
  }, [itemCount, scale])

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Cart, ${itemCount} items`}
        onPress={() => router.push('/cart')}
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.label}>Cart {itemCount}</Text>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  button: {
    minWidth: 60,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.brandSoft,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.brandDark,
  },
})
