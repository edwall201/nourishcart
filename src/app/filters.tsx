import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useState } from 'react'
import { InputAccessoryView, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Button from '../components/Button'
import Chip from '../components/Chip'
import { defaultFilters, useFilters, type SortOrder } from '../state/filters'
import { colors, fonts } from '../theme'
import type { DietaryPreference } from '../types'

const preferences: { label: string; value: DietaryPreference }[] = [
  { label: 'Any diet', value: 'none' },
  { label: 'Vegan', value: 'vegan' },
  { label: 'Vegetarian', value: 'vegetarian' },
]

const sortOptions: { label: string; value: SortOrder }[] = [
  { label: 'Recommended', value: 'recommended' },
  { label: 'Price: low to high', value: 'price-ascending' },
  { label: 'Price: high to low', value: 'price-descending' },
  { label: 'Name: A to Z', value: 'name' },
]

const keyboardAccessoryID = Platform.OS === 'ios' ? 'filters-keyboard' : undefined

function parseLimit(value: string): number | null {
  if (value.trim() === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : NaN
}

export default function Filters() {
  const { filters, setFilters } = useFilters()
  const [preference, setPreference] = useState(filters.preference)
  const [avoidIngredients, setAvoidIngredients] = useState(filters.avoidIngredients.join(', '))
  const [minProtein, setMinProtein] = useState(filters.minProteinG?.toString() ?? '')
  const [maxCarbs, setMaxCarbs] = useState(filters.maxCarbsG?.toString() ?? '')
  const [sort, setSort] = useState(filters.sort)
  const minProteinG = parseLimit(minProtein)
  const maxCarbsG = parseLimit(maxCarbs)
  const invalidProtein = Number.isNaN(minProteinG)
  const invalidCarbs = Number.isNaN(maxCarbsG)

  function reset() {
    setPreference(defaultFilters.preference)
    setAvoidIngredients('')
    setMinProtein('')
    setMaxCarbs('')
    setSort(defaultFilters.sort)
  }

  function apply() {
    if (invalidProtein || invalidCarbs) return
    setFilters({
      preference,
      avoidIngredients: [...new Set(avoidIngredients.split(',').map((ingredient) => ingredient.trim().toLowerCase()).filter(Boolean))],
      minProteinG,
      maxCarbsG,
      sort,
    })
    router.back()
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">Filters and sorting</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          onPress={() => router.back()}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={24} color={colors.brandDark} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">Dietary preference</Text>
          <View style={styles.chips}>
            {preferences.map((option) => (
              <Chip key={option.value} label={option.label} selected={preference === option.value} onPress={() => setPreference(option.value)} style={styles.dietChip} />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">Nutrition per serving</Text>
          <Text style={styles.label}>Minimum protein (g)</Text>
          <TextInput
            accessibilityLabel="Minimum protein in grams"
            value={minProtein}
            onChangeText={setMinProtein}
            keyboardType="decimal-pad"
            inputAccessoryViewID={keyboardAccessoryID}
            placeholder="No minimum"
            placeholderTextColor={colors.muted}
            style={[styles.input, invalidProtein && styles.invalidInput]}
          />
          {invalidProtein && <Text accessibilityRole="alert" style={styles.error}>Enter zero or a positive number.</Text>}
          <Text style={styles.label}>Maximum carbs (g)</Text>
          <TextInput
            accessibilityLabel="Maximum carbs in grams"
            value={maxCarbs}
            onChangeText={setMaxCarbs}
            keyboardType="decimal-pad"
            inputAccessoryViewID={keyboardAccessoryID}
            placeholder="No maximum"
            placeholderTextColor={colors.muted}
            style={[styles.input, invalidCarbs && styles.invalidInput]}
          />
          {invalidCarbs && <Text accessibilityRole="alert" style={styles.error}>Enter zero or a positive number.</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">Ingredients to avoid</Text>
          <TextInput
            accessibilityLabel="Ingredients to avoid, separated by commas"
            value={avoidIngredients}
            onChangeText={setAvoidIngredients}
            placeholder="e.g. soy, wheat"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            inputAccessoryViewID={keyboardAccessoryID}
            returnKeyType="done"
            onSubmitEditing={Keyboard.dismiss}
            style={styles.input}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">Sort by</Text>
          <View accessibilityRole="radiogroup">
            {sortOptions.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: sort === option.value }}
                onPress={() => setSort(option.value)}
                style={styles.sortRow}
              >
                <Text style={styles.sortLabel}>{option.label}</Text>
                <Ionicons name={sort === option.value ? 'radio-button-on' : 'radio-button-off'} size={22} color={sort === option.value ? colors.brand : colors.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.resetButton}><Button title="Reset" variant="secondary" onPress={reset} /></View>
        <View style={styles.applyButton}><Button title="Apply filters" onPress={apply} disabled={invalidProtein || invalidCarbs} /></View>
      </View>
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={keyboardAccessoryID} backgroundColor={colors.surface}>
          <View style={styles.keyboardToolbar}>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss keyboard" onPress={Keyboard.dismiss} style={styles.doneButton}>
              <Text style={styles.doneLabel}>Done</Text>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 12 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 24, color: colors.brandDark },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingBottom: 24 },
  section: { paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  heading: { fontFamily: fonts.semibold, fontSize: 17, color: colors.brandDark, marginBottom: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dietChip: { paddingHorizontal: 18 },
  label: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginBottom: 8, marginTop: 10 },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.brandSoft, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.surface, color: colors.brandDark, fontFamily: fonts.regular, fontSize: 15 },
  invalidInput: { borderColor: '#a52a2a' },
  error: { fontFamily: fonts.regular, fontSize: 12, color: '#a52a2a', marginTop: 6 },
  sortRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  sortLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.brandDark },
  footer: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingVertical: 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  resetButton: { flex: 1 },
  applyButton: { flex: 2 },
  keyboardToolbar: { flexDirection: 'row', justifyContent: 'flex-end', borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 16 },
  doneButton: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  doneLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brand },
})
