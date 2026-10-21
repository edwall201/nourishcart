import { router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text, TextInput } from 'react-native'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import Screen from '../../components/Screen'
import { normalizeBarcode } from '../../lib/barcode'
import { colors, fonts, fontSize, radius, spacing } from '../../theme'

export default function LookupManual() {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  function lookup() {
    const barcode = normalizeBarcode(value)
    if (!barcode) {
      setError('Enter a valid 8, 12, 13, or 14-digit product barcode, including its check digit.')
      return
    }
    router.push({ pathname: '/lookup/result', params: { barcode } })
  }

  return (
    <Screen back={{ label: 'Scan', href: '/scan' }}>
      <LookupMessage title="Enter barcode">Type the numbers printed below the product barcode, including any leading zeros.</LookupMessage>
      <Text style={styles.label}>Product barcode</Text>
      <TextInput
        accessibilityLabel="Product barcode"
        value={value}
        onChangeText={text => { setValue(text); setError(null) }}
        keyboardType="number-pad"
        returnKeyType="search"
        autoCorrect={false}
        maxLength={14}
        placeholder="e.g. 012345678905"
        placeholderTextColor={colors.muted}
        onSubmitEditing={lookup}
        style={styles.input}
      />
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <Button title="Look up product" onPress={lookup} disabled={!value.trim()} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.brandDark },
  input: { fontFamily: fonts.regular, fontSize: 18, padding: spacing.lg, borderWidth: 1, borderColor: colors.brandSoft, borderRadius: radius.md, color: colors.brandDark, backgroundColor: colors.surface },
  error: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.brandDark, lineHeight: 22 },
})
