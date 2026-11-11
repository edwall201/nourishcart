import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { dailyContribution, defaultNutrients, formatAmount, nutrients } from '../data/nutrients'
import { colors, fonts, spacing } from '../theme'
import type { DietaryProfile, Nutrition } from '../types'

export default function NutritionOverview({ nutrition, profile, onEdit }: { nutrition: Nutrition; profile: DietaryProfile; onEdit: () => void }) {
  const [servings, setServings] = useState(1)
  const [portionOpen, setPortionOpen] = useState(false)
  const [fullOpen, setFullOpen] = useState(false)
  const watched = profile.watchedNutrients ?? defaultNutrients
  const selected = nutrients.filter(({ id }) => watched.includes(id))

  const hasAnyTarget = selected.some(({ id }) => profile.dailyTargets?.[id] != null)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Nutrition</Text>
        <Pressable accessibilityRole="button" onPress={onEdit} style={styles.editButton}>
          <Text style={styles.editLink}>Edit targets ›</Text>
        </Pressable>
      </View>

      <View style={styles.legend}>
        <Text style={styles.legendItem}><Text style={{ color: colors.brand }}>●</Text> Within target</Text>
        <Text style={styles.legendItem}><Text style={{ color: '#a56823' }}>●</Text> Over limit</Text>
        <Text style={styles.legendItem}><Text style={{ color: '#b0b8c1' }}>●</Text> No target</Text>
      </View>

      {!hasAnyTarget && selected.length > 0 && (
        <Pressable accessibilityRole="button" onPress={onEdit} style={styles.noTargetBanner}>
          <Text style={styles.noTargetText}>Set your daily targets to see how this product compares  ›</Text>
        </Pressable>
      )}

      {selected.length === 0 && (
        <Text style={styles.empty}>No nutrients selected. Tap &quot;Edit targets&quot; to choose highlights.</Text>
      )}

      {selected.map((nutrient) => {
        const value = nutrition[nutrient.id]
        const target = profile.dailyTargets?.[nutrient.id]
        const percent = dailyContribution(value, servings, target)
        const overLimit = percent !== null && nutrient.direction === 'limit' && percent > 100
        const percentLabel = percent === null ? '' : percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`
        const barColor = overLimit ? '#a56823' : colors.brand

        const dotColor = percent === null ? '#b0b8c1' : overLimit ? '#a56823' : colors.brand

        return (
          <View key={nutrient.id} style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.labelRow}>
                <Text style={[styles.dot, { color: dotColor }]}>●</Text>
                <Text style={styles.nutrientLabel}>{nutrient.label}</Text>
              </View>
              <View style={styles.amountBlock}>
                <Text style={styles.amount}>{value == null ? '—' : formatAmount(value * servings, nutrient.unit)}</Text>
                {percentLabel ? (
                  <View style={[styles.pctBadge, { backgroundColor: overLimit ? '#f9edda' : colors.brandTint }]}>
                    <Text style={[styles.pctText, { color: overLimit ? '#805827' : colors.brand }]}>{percentLabel}</Text>
                  </View>
                ) : null}
              </View>
            </View>
            {percent !== null && (
              <View
                accessibilityRole="progressbar"
                accessibilityLabel={`${nutrient.label}: ${percentLabel} of your daily ${nutrient.direction === 'limit' ? 'upper limit' : 'goal'}`}
                accessibilityValue={{ min: 0, max: 100, now: Math.min(100, percent), text: percentLabel }}
                style={styles.track}
              >
                <View style={[styles.fill, { width: `${Math.min(100, percent)}%`, backgroundColor: barColor }]} />
              </View>
            )}
          </View>
        )
      })}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: portionOpen }}
        style={styles.accordion}
        onPress={() => setPortionOpen(!portionOpen)}
      >
        <Text style={styles.accordionLabel}>Adjust portion  ({servings} {servings === 1 ? 'serving' : 'servings'})</Text>
        <Text style={styles.accordionCaret}>{portionOpen ? '−' : '+'}</Text>
      </Pressable>
      {portionOpen && (
        <View style={styles.portionBody}>
          <View style={styles.portionRow}>
            <Text style={styles.portionDesc}>One serving: {nutrition.servingSize}</Text>
            <View style={styles.controls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease planned servings"
                hitSlop={0}
                disabled={servings <= 0.5}
                onPress={() => setServings((s) => s - 0.5)}
                style={[styles.control, servings <= 0.5 && styles.disabled]}
              >
                <Text style={styles.controlText}>−</Text>
              </Pressable>
              <Text style={styles.servingsValue} accessibilityLiveRegion="polite">{servings}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Increase planned servings"
                hitSlop={0}
                disabled={servings >= 10}
                onPress={() => setServings((s) => s + 0.5)}
                style={[styles.control, servings >= 10 && styles.disabled]}
              >
                <Text style={styles.controlText}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: fullOpen }}
        style={styles.accordion}
        onPress={() => setFullOpen(!fullOpen)}
      >
        <Text style={styles.accordionLabel}>Full nutrition table</Text>
        <Text style={styles.accordionCaret}>{fullOpen ? '−' : '+'}</Text>
      </Pressable>
      {fullOpen && (
        <View style={styles.fullTable}>
          {nutrients.map((nutrient) => (
            <View key={nutrient.id} style={styles.tableRow}>
              <Text style={styles.tableLabel}>{nutrient.label}</Text>
              <Text style={styles.tableValue}>
                {nutrition[nutrient.id] == null ? '—' : formatAmount(nutrition[nutrient.id]!, nutrient.unit)}
              </Text>
            </View>
          ))}
          <Text style={styles.tableNote}>Per {nutrition.servingSize} serving</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  header: { flexWrap: 'wrap', gap: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.brandDark },
  editButton: { minHeight: 52, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 10, backgroundColor: colors.brandTint },
  editLink: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brand },
  empty: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, lineHeight: 24 },
  legend: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  legendItem: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted },
  noTargetBanner: { minHeight: 56, justifyContent: 'center', backgroundColor: colors.brandTint, borderRadius: 10, padding: 12 },
  noTargetText: { fontFamily: fonts.medium, fontSize: 16, color: colors.brand, lineHeight: 24 },
  card: { gap: 6 },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  dot: { fontSize: 16, lineHeight: 24 },
  nutrientLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark, flexShrink: 1 },
  amountBlock: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  amount: { fontFamily: fonts.bold, fontSize: 16, color: colors.brandDark },
  pctBadge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  pctText: { fontFamily: fonts.semibold, fontSize: 16 },
  track: { height: 6, overflow: 'hidden', borderRadius: 4, backgroundColor: colors.brandTint },
  fill: { height: 6, borderRadius: 4 },
  accordion: { minHeight: 56, gap: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border },
  accordionLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  accordionCaret: { fontFamily: fonts.bold, fontSize: 20, color: colors.brand },
  portionBody: { paddingBottom: 8 },
  portionRow: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  portionDesc: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, flexShrink: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  control: { width: 52, height: 52, borderRadius: 10, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  controlText: { fontSize: 20, color: colors.brand, fontFamily: fonts.medium },
  servingsValue: { minWidth: 28, textAlign: 'center', color: colors.brandDark, fontFamily: fonts.semibold, fontSize: 16 },
  disabled: { opacity: 0.35 },
  fullTable: { gap: 8, paddingBottom: 8 },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tableLabel: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted },
  tableValue: { fontFamily: fonts.semibold, fontSize: 16, color: colors.brandDark },
  tableNote: { fontFamily: fonts.regular, fontSize: 16, color: colors.muted, marginTop: 4 },
})
