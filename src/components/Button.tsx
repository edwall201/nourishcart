import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, fonts, fontSize, radius } from '../theme'

type Props = {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary'
  disabled?: boolean
}

// Full-width button from Figma: 52 pt tall, 16 pt corners, Inter Bold 15.
export default function Button({ title, onPress, variant = 'primary', disabled }: Props) {
  const primary = variant === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.label, { color: primary ? colors.surface : colors.brandDark }]}>{title}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  },
})
