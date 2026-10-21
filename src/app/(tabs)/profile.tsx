import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import { dietaryStyles as ui, InfoCard } from '../../components/DietaryUI'
import { defaultNutrients, formatAmount, nutrients } from '../../data/nutrients'
import Screen from '../../components/Screen'
import { useProfile } from '../../state/profile'
import { colors, fonts } from '../../theme'

export default function Profile() {
  const { profile } = useProfile()
  const diet = { vegan: 'Vegan', vegetarian: 'Vegetarian', none: 'No dietary preference' }[profile.preference]
  return <Screen>
    <Text style={ui.title}>Your preferences</Text>
    <Text style={ui.subtitle}>Keep your shopping profile up to date.</Text>
    <View style={styles.summary}>
      <Text style={styles.summaryTitle}>My dietary profile</Text>
      <Text style={ui.small}>{diet} · Your nutrient highlights</Text>
    </View>
    <View style={ui.section}>
      <Text style={ui.label}>Nutrients you follow</Text>
      <Text style={ui.input}>{nutrients.filter(({ id }) => (profile.watchedNutrients ?? defaultNutrients).includes(id)).map(({ label }) => label).join(' · ') || 'None selected'}</Text>
    </View>
    <View style={ui.section}>
      <Text style={ui.label}>Your daily targets</Text>
      {nutrients.filter(({ id }) => profile.dailyTargets?.[id] !== undefined).map((nutrient) => <View key={nutrient.id} style={ui.row}>
        <Text style={ui.label}>{nutrient.label} {nutrient.direction === 'limit' ? 'upper limit' : 'goal'}</Text>
        <Text style={ui.label}>{formatAmount(profile.dailyTargets![nutrient.id]!, nutrient.unit)}</Text>
      </View>)}
      {!nutrients.some(({ id }) => profile.dailyTargets?.[id] !== undefined) && <Text style={ui.input}>Not set · Nutrient amounts only</Text>}
      <Text style={ui.small}>Preferences select what to show. They do not assign daily amounts.</Text>
    </View>
    <View style={ui.section}>
      <Text style={ui.label}>Ingredients to avoid</Text>
      <Text style={ui.input}>{profile.avoidIngredients.join(', ') || 'None selected'}</Text>
    </View>
    <View style={ui.section}><InfoCard title="Make informed comparisons">Unknown data is clearly marked.</InfoCard></View>
    <View style={ui.cta}><Button title="Edit dietary preferences" onPress={() => router.push('/onboarding?edit=true')} /></View>
  </Screen>
}

const styles = StyleSheet.create({
  summary: { marginTop: 20, borderRadius: 16, padding: 18, gap: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  summaryTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.brandDark },
})
