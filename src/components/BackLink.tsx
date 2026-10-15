import { router, type Href } from 'expo-router'
import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, fonts } from '../theme'

export type BackTarget = {
  label: string // "Shop" → "‹ Shop"
  href: Href // where to go when there is no previous screen (e.g. opened from a link)
}

// "‹ Shop" style back link from Figma (Inter Bold 14 there; 16 here for a bigger target).
export default function BackLink({ label, href }: BackTarget) {
  function goBack() {
    if (router.canGoBack()) router.back()
    else router.replace(href)
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Back to ${label}`}
      onPress={goBack}
      hitSlop={12}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.label}>‹ {label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'flex-start',
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.brand,
  },
})
