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
  const [addedTargets, setAddedTargets] = useState<NutrientId[]>(() =>
    nutrients.filter(({ id }) => targets[id]?.trim()).map(({ id }) => id))
  const selected = nutrients.filter(({ id }) => watchedNutrients.includes(id))
  const defaults = selected.slice(0, 2).map(({ id }) => id)
  const visible = selected.filter(({ id }) =>
    !hiddenTargets.includes(id) && (defaults.includes(id) || addedTargets.includes(id)))
  const available = selected.filter(({ id }) => !visible.some((nutrient) => nutrient.id === id))

  function addTargets() {
    const ids = available.filter(({ id }) => pending.includes(id)).map(({ id }) => id)
    setAddedTargets((current) => [...new Set([...current, ...ids])])
    setHiddenTargets((current) => current.filter((id) => !ids.includes(id)))
    setPending([])
    setPickerOpen(false)
  }

  function removeTarget(id: NutrientId) {
    setHiddenTargets((current) => [...new Set([...current, id])])
    const next = { ...targets }
    delete next[id]
    onChange(next)
  }

  return <View style={ui.section}>
    <Text style={styles.title}>Daily targets (optional)</Text>
    <Text style={ui.small}>Enter daily amounts for your selected nutrients, or leave blank.</Text>
    {visible.map((nutrient) => <View key={nutrient.id} style={styles.target}>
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
    <Button title="+ Add daily target" variant="secondary"
      disabled={available.length === 0} onPress={() => { Keyboard.dismiss(); setPending([]); setPickerOpen(true) }} />

    <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close nutrient list"
          onPress={() => setPickerOpen(false)} />
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text style={styles.title}>Add daily targets</Text>
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent} keyboardShouldPersistTaps="handled">
            {available.map((nutrient) => <Pressable key={nutrient.id} accessibilityRole="checkbox"
              accessibilityState={{ checked: pending.includes(nutrient.id) }}
              accessibilityLabel={`${nutrient.label} daily target`}
              onPress={() => setPending((current) => current.includes(nutrient.id)
                ? current.filter((id) => id !== nutrient.id) : [...current, nutrient.id])}
              style={[styles.choice, pending.includes(nutrient.id) && styles.selected]}>
              <Text style={styles.label}>{nutrient.label} ({nutrient.unit})</Text>
              <Text style={styles.check}>{pending.includes(nutrient.id) ? '✓' : '○'}</Text>
            </Pressable>)}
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
  dialog: { width: '100%', maxWidth: 360, alignSelf: 'center', maxHeight: '65%', padding: 20, gap: 12, borderRadius: 24, backgroundColor: colors.background },
  list: { flexShrink: 1 },
  selected: { backgroundColor: colors.brandTint, borderColor: colors.brand },
  check: { fontFamily: fonts.bold, fontSize: 20, color: colors.brand },
  listContent: { gap: 8, paddingVertical: 8 },
  choice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
})
