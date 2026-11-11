import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

type Props = { value: number; onChange: (value: number) => void; productName: string; compact?: boolean; large?: boolean }

export default function QuantitySelector({ value, onChange, productName, compact = false, large = false }: Props) {
  return <View style={[styles.row, compact && styles.compactRow]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Buy fewer ${productName}`} disabled={value <= 1}
      onPress={() => onChange(value - 1)} hitSlop={compact ? 6 : 0}
      style={[styles.button, large && styles.largeButton, compact && styles.compactButton, value <= 1 && styles.disabled]}>
      <Text style={styles.symbol}>−</Text>
    </Pressable>
    <Text accessibilityLabel={`${productName} purchase quantity`} accessibilityLiveRegion="polite" style={[styles.value, compact && styles.compactValue]}>{value}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Buy more ${productName}`} disabled={value >= 99}
      onPress={() => onChange(value + 1)} hitSlop={compact ? 6 : 0}
      style={[styles.button, large && styles.largeButton, compact && styles.compactButton, value >= 99 && styles.disabled]}>
      <Text style={styles.symbol}>+</Text>
    </Pressable>
  </View>
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: { width: 52, height: 52, borderRadius: 10, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  largeButton: { width: 60, height: 60, borderRadius: 14 },
  compactButton: { width: 24, height: 28, borderRadius: 6 },
  compactRow: { gap: 2 },
  compactValue: { minWidth: 18, fontSize: 12 },
  symbol: { fontFamily: fonts.semibold, fontSize: 24, color: colors.brandDark },
  value: { minWidth: 22, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 18, color: colors.brandDark },
  disabled: { opacity: 0.35 },
})
