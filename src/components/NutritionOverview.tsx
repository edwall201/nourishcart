import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { dailyContribution, defaultNutrients, formatAmount, nutrients } from '../data/nutrients'
import { colors, fonts } from '../theme'
import type { DietaryProfile, Nutrition } from '../types'
import { dietaryStyles as ui } from './DietaryUI'

export default function NutritionOverview({ nutrition, profile, onEdit }: { nutrition: Nutrition; profile: DietaryProfile; onEdit: () => void }) {
  const [servings, setServings] = useState(1)
  const watched = profile.watchedNutrients ?? defaultNutrients
  const [expanded, setExpanded] = useState(false)
  const selected = nutrients.filter(({ id }) => watched.includes(id))

  return <View style={styles.container}>
    <Text style={styles.title}>How this portion fits your day</Text>
    <Text style={ui.small}>One serving: {nutrition.servingSize}. Adjust the portion to explore its contribution.</Text>
    <View style={styles.portion}>
      <Text style={styles.portionLabel}>Planned portion</Text>
      <View style={styles.controls}>
        <Pressable accessibilityRole="button" accessibilityLabel="Decrease planned servings" hitSlop={8} disabled={servings <= 0.5}
          onPress={() => setServings((current) => current - 0.5)} style={[styles.control, servings <= 0.5 && styles.disabled]}><Text style={styles.controlText}>−</Text></Pressable>
        <Text style={styles.servings} accessibilityLiveRegion="polite">{servings} {servings === 1 ? 'serving' : 'servings'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Increase planned servings" hitSlop={8} disabled={servings >= 10}
          onPress={() => setServings((current) => current + 0.5)} style={[styles.control, servings >= 10 && styles.disabled]}><Text style={styles.controlText}>+</Text></Pressable>
      </View>
    </View>
    {selected.map((nutrient) => {
      const value = nutrition[nutrient.id]
      const target = profile.dailyTargets?.[nutrient.id]
      const percent = dailyContribution(value, servings, target)
      const overLimit = percent !== null && nutrient.direction === 'limit' && percent > 100
      const percentLabel = percent === null ? '' : percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`
      return <View key={nutrient.id} style={styles.card}>
        <View style={ui.row}>
          <Text style={styles.label}>{nutrient.label}</Text>
          <Text style={styles.amount}>{value == null ? 'Unknown' : formatAmount(value * servings, nutrient.unit)}</Text>
        </View>
        {percent !== null ? <>
          <View accessibilityRole="progressbar" accessibilityLabel={`${nutrient.label}: ${percentLabel} of your daily ${nutrient.direction === 'limit' ? 'upper limit' : 'goal'}`}
            accessibilityValue={{ min: 0, max: 100, now: Math.min(100, percent), text: percentLabel }} style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(100, percent)}%`, backgroundColor: overLimit ? '#a56823' : colors.brand }]} />
          </View>
          <Text style={styles.goal}>{nutrient.direction === 'limit'
            ? `${percentLabel} of your daily upper limit${overLimit ? ' · Above your limit' : ''}`
            : `${percentLabel} of your daily goal${percent >= 100 ? ' · Goal covered by this portion' : ''}`}</Text>
          <Text style={styles.goal}>Your daily {nutrient.direction === 'limit' ? 'upper limit' : 'goal'}: {formatAmount(target!, nutrient.unit)}</Text>
        </> : <Text style={value == null ? ui.small : styles.goal}>{value == null
          ? 'No data available. Contribution cannot be calculated.'
          : 'No daily target set. Add your own target to see a percentage.'}</Text>}
      </View>
    })}
    {selected.length === 0 && <Text style={ui.small}>No nutrients selected. Choose your highlights in preferences, or view full nutrition below.</Text>}
    <Pressable accessibilityRole="button" onPress={onEdit}><Text style={styles.link}>Edit nutrients & daily targets ›</Text></Pressable>
    <Text style={ui.small}>This is a portion preview, not a record of what you ate. Cart quantity is separate.</Text>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.fullToggle}>
      <Text style={styles.label}>{expanded ? 'Hide' : 'View'} full nutrition per serving {expanded ? '−' : '+'}</Text>
    </Pressable>
    {expanded && <View style={styles.full}>
      <Text style={ui.small}>Per {nutrition.servingSize} serving, regardless of the planned portion above.</Text>
      {nutrients.map((nutrient) => <View key={nutrient.id} style={ui.row}>
        <Text style={ui.label}>{nutrient.label}</Text>
        <Text style={ui.label}>{nutrition[nutrient.id] == null ? 'Unknown' : formatAmount(nutrition[nutrient.id]!, nutrient.unit)}</Text>
      </View>)}
      <Text style={ui.small}>Total sugars includes naturally occurring sugars. Added sugars are not separately available in this preview.</Text>
    </View>}
  </View>
}

const styles = StyleSheet.create({
  container: { gap: 8, marginTop: 6 },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.brandDark },
  portion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 4 },
  portionLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.brandDark },
  controls: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  control: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  controlText: { fontSize: 18, color: colors.brand, fontFamily: fonts.medium },
  servings: { minWidth: 25, textAlign: 'center', color: colors.brandDark, fontFamily: fonts.medium, fontSize: 12 },
  disabled: { opacity: 0.35 },
  card: { padding: 10, gap: 6, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  goal: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 17, color: colors.brandDark },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.brandDark, flexShrink: 1 },
  amount: { fontFamily: fonts.bold, fontSize: 15, color: colors.brandDark },
  track: { height: 6, overflow: 'hidden', borderRadius: 4, backgroundColor: colors.brandTint },
  fill: { height: 6, borderRadius: 4 },
  link: { fontFamily: fonts.semibold, color: colors.brand, fontSize: 14, paddingVertical: 10 },
  fullToggle: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border },
  full: { gap: 10 },
})
