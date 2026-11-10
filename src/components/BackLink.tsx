import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

export type BackTarget = {
  label: string // "Shop" → "‹ Shop"
  href: Href // where to go when there is no previous screen (e.g. opened from a link)
}

// Shared back link with the same text size and touch target as screen-specific links.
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
      <BackLinkLabel label={label} />
    </Pressable>
  )
}

export function BackLinkLabel({ label }: { label: string }) {
  return (
    <View style={styles.content}>
      <Ionicons name="chevron-back" size={26} color={colors.brand}
        accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      <Text style={styles.label}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  link: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 26,
    color: colors.brand,
  },
})
