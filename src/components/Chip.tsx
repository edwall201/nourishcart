import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native'
import { colors, fonts } from '../theme'

type Props = {
  label: string
  selected?: boolean
  onPress?: () => void
  style?: StyleProp<ViewStyle> // e.g. a fixed width from Figma
}

// Rounded 36 pt chip from Figma (category tabs, Filters button, diet options).
export default function Chip({ label, selected = false, onPress, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.selected : styles.unselected,
        style,
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={[styles.label, { color: selected ? colors.surface : colors.brandDark }]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  chip: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.brand,
  },
  unselected: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.brandSoft,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 12,
  },
})
