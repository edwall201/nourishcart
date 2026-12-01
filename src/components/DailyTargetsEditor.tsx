import { useState } from 'react'
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { nutrients, type NutrientId } from '../data/nutrients'
import { colors, fonts } from '../theme'
import { dietaryStyles as ui } from './DietaryUI'

type Targets = Partial<Record<NutrientId, string>>
type Props = {
  targets: Targets
  onChange: (targets: Targets) => void
  watched: NutrientId[]
}

export default function DailyTargetsEditor({ targets, onChange, watched }: Props) {
  const [visibleTargets, setVisibleTargets] = useState<NutrientId[]>(() => {
    const saved = nutrients.filter(({ id }) => watched.includes(id) && targets[id]?.trim()).map(({ id }) => id)
    const defaults = watched.slice(0, 2)
    return [...new Set<NutrientId>([...defaults, ...saved])]
  })
  const [prevWatched, setPrevWatched] = useState(watched)
  if (watched !== prevWatched) {
    setPrevWatched(watched)
    const stillValid = visibleTargets.filter((id) => watched.includes(id))
    const defaults = watched.slice(0, 2)
    setVisibleTargets([...new Set<NutrientId>([...defaults, ...stillValid])])
  }
  const [pickerOpen, setPickerOpen] = useState(false)
  const watchedNutrients = nutrients.filter(({ id }) => watched.includes(id))
  const shownTargets = visibleTargets.filter((id) => watched.includes(id))
  const available = watchedNutrients.filter(({ id }) => !shownTargets.includes(id))

  function addTarget(id: NutrientId) {
    setVisibleTargets((current) => [...current, id])
    setPickerOpen(false)
  }

  function removeTarget(id: NutrientId) {
    setVisibleTargets((current) => current.filter((value) => value !== id))
    const next = { ...targets }
    delete next[id]
    onChange(next)
  }

  return <View style={ui.section}>
    <Text style={styles.title}>Daily targets (optional)</Text>
    <Text style={ui.small}>Set daily goals for your selected nutrients, or leave amounts blank.</Text>
    {watchedNutrients.filter(({ id }) => shownTargets.includes(id)).map((nutrient) => <View key={nutrient.id} style={styles.target}>
      <View style={ui.row}>
        <Text style={styles.label}>{nutrient.label} · daily {nutrient.direction === 'limit' ? 'upper limit' : 'goal'} ({nutrient.unit})</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${nutrient.label} daily target`}
          onPress={() => removeTarget(nutrient.id)} style={styles.remove}>
          <Text style={styles.removeLabel}>Remove</Text>
        </Pressable>
      </View>
      <TextInput accessibilityLabel={`${nutrient.label} daily target in ${nutrient.unit}`} style={ui.input}
        value={targets[nutrient.id] ?? ''} onChangeText={(value) => onChange({ ...targets, [nutrient.id]: value })}
        keyboardType="decimal-pad" placeholder="Not set" placeholderTextColor={colors.muted} />
    </View>)}
    <Pressable accessibilityRole="button" accessibilityLabel="Add daily target" accessibilityState={{ expanded: pickerOpen, disabled: available.length === 0 }}
      disabled={available.length === 0} style={styles.addButton}
      onPress={() => { Keyboard.dismiss(); setPickerOpen((open) => !open) }}>
      <Text style={styles.label}>{available.length ? `+ Add daily target ${pickerOpen ? '▴' : '▾'}` : 'All nutrients added'}</Text>
    </Pressable>
    {pickerOpen && available.length > 0 && <ScrollView style={styles.dropdown} nestedScrollEnabled>
      {available.map((nutrient) => <Pressable key={nutrient.id} accessibilityRole="button"
        accessibilityLabel={`Add ${nutrient.label} daily target`} onPress={() => addTarget(nutrient.id)} style={styles.choice}>
        <Text style={styles.label}>{nutrient.label} ({nutrient.unit})</Text>
        <Text style={styles.check}>+</Text>
      </Pressable>)}
    </ScrollView>}
    <Text style={ui.small}>Remove clears the amount. Adding a target does not change your nutrient highlights.</Text>
  </View>
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, color: colors.brandDark, fontSize: 20 },
  label: { ...ui.label, flexShrink: 1 },
  target: { gap: 8, marginTop: 8 },
  remove: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
  removeLabel: { fontFamily: fonts.medium, color: colors.muted, fontSize: 12 },
  addButton: { minHeight: 52, padding: 14, borderWidth: 1, borderColor: colors.brand, borderRadius: 12, justifyContent: 'center' },
  dropdown: { maxHeight: 260, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  check: { fontFamily: fonts.bold, fontSize: 20, color: colors.brand },
  listContent: { gap: 8, paddingVertical: 8 },
  choice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
})
