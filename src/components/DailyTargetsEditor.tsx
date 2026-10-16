import { useState } from 'react'
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { nutrients, type NutrientId } from '../data/nutrients'
import { colors, fonts } from '../theme'
import Button from './Button'
import { dietaryStyles as ui } from './DietaryUI'

type Targets = Partial<Record<NutrientId, string>>
type Props = {
  targets: Targets
  watchedNutrients: NutrientId[]
  onChange: (targets: Targets) => void
}

export default function DailyTargetsEditor({ targets, watchedNutrients, onChange }: Props) {
  const [hiddenTargets, setHiddenTargets] = useState<NutrientId[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pending, setPending] = useState<NutrientId[]>([])
  const available = nutrients.filter(({ id }) => watchedNutrients.includes(id) && hiddenTargets.includes(id))

  function addTargets() {
    setHiddenTargets((current) => current.filter((id) => !pending.includes(id)))
    setPickerOpen(false)
    setPending([])
  }

  function removeTarget(id: NutrientId) {
    setHiddenTargets((current) => [...new Set([...current, id])])
    const next = { ...targets }
    delete next[id]
    onChange(next)
  }

  return <View style={ui.section}>
    <Text style={styles.title}>Daily targets (optional)</Text>
    <Text style={ui.small}>Fields follow the nutrients you selected above. Enter your own daily amounts, or leave them blank. Preferences never set amounts.</Text>
    {nutrients.filter(({ id }) => watchedNutrients.includes(id) && !hiddenTargets.includes(id)).map((nutrient) => <View key={nutrient.id} style={styles.target}>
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
    {watchedNutrients.length === 0 && <Text style={ui.small}>Select nutrients above before adding daily targets.</Text>}
    <Button title={available.length ? '+ Add daily target' : watchedNutrients.length ? 'All followed nutrients added' : 'Select nutrients above first'} variant="secondary"
      disabled={available.length === 0} onPress={() => { Keyboard.dismiss(); setPending([]); setPickerOpen(true) }} />
    <Text style={ui.small}>Only nutrients you follow above can have target fields. Remove clears the amount and hides its field; use + to add it again. Unchecking a nutrient above keeps its entered value.</Text>

    <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
      <View style={styles.overlay}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text style={styles.title}>Add daily targets</Text>
          <Text style={ui.small}>Choose from the nutrients you already follow. To use another nutrient, select it above first. Amounts stay blank until you enter them.</Text>
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {available.map((nutrient) => {
              const selected = pending.includes(nutrient.id)
              return <Pressable key={nutrient.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected }}
                accessibilityLabel={`${nutrient.label}, ${nutrient.unit}`}
                onPress={() => setPending((current) => selected ? current.filter((id) => id !== nutrient.id) : [...current, nutrient.id])}
                style={[styles.choice, selected && styles.selected]}>
                <Text style={styles.label}>{nutrient.label} ({nutrient.unit})</Text>
                <Text style={styles.check}>{selected ? '✓' : '+'}</Text>
              </Pressable>
            })}
          </ScrollView>
          <Button title={`Add selected targets (${pending.length})`} disabled={pending.length === 0} onPress={addTargets} />
          <Button title="Cancel" variant="secondary" onPress={() => setPickerOpen(false)} />
        </View>
      </View>
    </Modal>
  </View>
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, color: colors.brandDark, fontSize: 20 },
  label: { ...ui.label, flexShrink: 1 },
  target: { gap: 8, marginTop: 8 },
  remove: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
  removeLabel: { fontFamily: fonts.medium, color: colors.muted, fontSize: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(23,61,50,0.45)', padding: 24, justifyContent: 'center' },
  dialog: { maxHeight: '85%', padding: 20, gap: 12, borderRadius: 24, backgroundColor: colors.background },
  list: { flexShrink: 1 },
  listContent: { gap: 8, paddingVertical: 8 },
  choice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  selected: { backgroundColor: colors.brandTint, borderColor: colors.brand },
  check: { fontFamily: fonts.bold, fontSize: 20, color: colors.brand },
})
