import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return <View style={dietaryStyles.callout}>
    <Text style={dietaryStyles.calloutTitle}>{title}</Text>
    <Text style={dietaryStyles.small}>{children}</Text>
  </View>
}

export const dietaryStyles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.brandDark },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.muted },
  section: { marginTop: 20, gap: 12 },
  label: { fontFamily: fonts.medium, fontSize: 13, color: colors.brandDark },
  input: { minHeight: 50, paddingHorizontal: 16, paddingVertical: 13, borderWidth: 1, borderColor: colors.brandSoft, borderRadius: 12, backgroundColor: colors.surface, color: colors.brandDark, fontFamily: fonts.regular, fontSize: 15 },
  callout: { padding: 16, gap: 10, borderRadius: 16, backgroundColor: colors.brandSoft },
  calloutTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.brandDark },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted },
  cta: { marginTop: 16, marginBottom: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
})
