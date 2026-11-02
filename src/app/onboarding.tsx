import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native'
import Button from '../components/Button'
import Chip from '../components/Chip'
import DailyTargetsEditor from '../components/DailyTargetsEditor'
import { dietaryStyles as ui, InfoCard } from '../components/DietaryUI'
import Screen from '../components/Screen'
import { useProducts } from '../state/ProductsProvider'
import { defaultNutrients, nutrients, nutritionPresets, validDailyTarget, type NutrientId } from '../data/nutrients'
import { useProfile } from '../state/profile'
import { colors } from '../theme'
import type { DietaryPreference } from '../types'

const options: { value: DietaryPreference; label: string }[] = [
  { value: 'vegan', label: 'Vegan' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'none', label: 'No preference' },
]

export default function Onboarding() {
  const { getProduct, loading, error } = useProducts()
  const { edit, returnProductId } = useLocalSearchParams<{ edit?: string; returnProductId?: string }>()
  const returnProduct = useMemo(
    () => typeof returnProductId === 'string' ? getProduct(returnProductId) : undefined,
    [getProduct, returnProductId],
  )
  const editing = edit === 'true'
  const { profile, saveProfile } = useProfile()
  const [preference, setPreference] = useState(profile.preference)
  const [avoid, setAvoid] = useState(profile.avoidIngredients.join(', '))
  const [watched, setWatched] = useState(profile.watchedNutrients ?? defaultNutrients)
  const [targets, setTargets] = useState<Partial<Record<NutrientId, string>>>(() =>
    Object.fromEntries(Object.entries(profile.dailyTargets ?? {}).map(([key, value]) => [key, String(value)])))
  const hasError = nutrients.some(({ id }) => !validDailyTarget(targets[id] ?? ''))

  function toggleNutrient(id: NutrientId) {
    setWatched((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id])
  }

  function save() {
    if (hasError) return
    const dailyTargets = Object.fromEntries(nutrients
      .filter(({ id }) => targets[id]?.trim() && validDailyTarget(targets[id]!))
      .map(({ id }) => [id, Number(targets[id])]))
    saveProfile({
      preference,
      avoidIngredients: [...new Set(avoid.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))],
      watchedNutrients: watched,
      dailyTargets,
      minProteinG: null,
      maxCarbsG: null,
    })
    if (returnProduct) router.dismissTo(`/product/${returnProduct.id}`)
    else router.replace(editing ? '/profile' : '/shop')
  }

  if (loading) return <View style={styles.status}><ActivityIndicator color={colors.brand} /></View>
  if (error) return <View style={styles.status}><Text style={ui.subtitle}>Unable to load products: {error}</Text></View>

  return <Screen back={{ label: returnProduct ? 'Product' : editing ? 'Profile' : 'Welcome', href: returnProduct ? `/product/${returnProduct.id}` : editing ? '/profile' : '/' }}>
    <Text style={ui.title}>Your food, your way</Text>
    <Text style={ui.subtitle}>Choose what matters to you. Update it anytime.</Text>
    <View style={ui.section}>
      <Text style={ui.label}>Dietary preference</Text>
      <View style={styles.options}>{options.map((option) => <Chip key={option.value} label={option.label} selected={preference === option.value} onPress={() => setPreference(option.value)} style={styles.chip} />)}</View>
      <Text style={ui.small}>You can add any nutrients you want to follow below, even after choosing a dietary preference. Diet choices do not set daily amounts.</Text>
    </View>
    <View style={ui.section}>
      <Text style={ui.label}>Nutrition preferences</Text>
      <Text style={ui.small}>Choose a shortcut, then add or remove any nutrients below. You are not limited to the preset; no amounts are set.</Text>
      <View style={styles.options}>{nutritionPresets.map((preset) => <Chip
        key={preset.label} label={preset.label}
        selected={preset.nutrients.length === watched.length && preset.nutrients.every((id) => watched.includes(id))}
        onPress={() => setWatched([...preset.nutrients])} style={styles.chip}
      />)}</View>
    </View>
    <View style={ui.section}>
      <Text style={ui.label}>Nutrients to show on product pages</Text>
      <View style={styles.options}>{nutrients.map((nutrient) => <Chip
        key={nutrient.id} label={nutrient.label} selected={watched.includes(nutrient.id)}
        onPress={() => toggleNutrient(nutrient.id)} style={styles.chip}
      />)}</View>
      <Text style={ui.small}>Selected a preference? You can still tap any extra nutrients here. Full nutrition remains available on every product.</Text>
    </View>
    <View style={ui.section}>
      <Text style={ui.label}>Ingredients to avoid</Text>
      <TextInput accessibilityLabel="Ingredients to avoid" style={ui.input} placeholder="Add ingredients…" placeholderTextColor={colors.muted} value={avoid} onChangeText={setAvoid} autoCapitalize="none" />
      <Text style={ui.small}>Separate ingredients with commas, e.g. soy, wheat.</Text>
    </View>
    <DailyTargetsEditor targets={targets} onChange={setTargets} />
    {hasError && <Text accessibilityRole="alert" style={ui.small}>Daily targets must be positive numbers, or left blank.</Text>}
    <InfoCard title="Your preferences, your choice">Product nutrition is per serving. Missing data is marked Unknown. Total sugars and added sugars are different; this preview tracks total sugars.</InfoCard>
    <View style={ui.cta}><Button title={editing ? 'Save preferences' : 'Save & start shopping'} onPress={save} disabled={hasError} /></View>
  </Screen>
}

const styles = StyleSheet.create({
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 17 },
})
