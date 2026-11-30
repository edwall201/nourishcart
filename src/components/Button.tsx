import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, fonts, fontSize, radius } from '../theme'

type Props = {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary'
  disabled?: boolean
  large?: boolean
  compact?: boolean
}

// Full-width actions can grow with wrapped labels and larger system text.
export default function Button({ title, onPress, variant = 'primary', disabled, large = false, compact = false }: Props) {
  const primary = variant === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        large && styles.large,
        compact && styles.compact,
        primary ? styles.primary : styles.secondary,
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.label, large && styles.largeLabel, compact && styles.compactLabel, { color: primary ? colors.surface : colors.brandDark }]}>{title}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: 40, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
  compactLabel: { fontSize: 14, lineHeight: 20 },
  large: { minHeight: 60, paddingVertical: 18 },
  largeLabel: { fontSize: 18, lineHeight: 24 },
  primary: {
    backgroundColor: colors.brand,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.brandSoft,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize.button,
    textAlign: 'center',
  },
})
