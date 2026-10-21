import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, fontSize, radius, spacing } from '../theme'

export default function LookupMessage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { padding: spacing.xl, gap: spacing.md, borderRadius: radius.lg, backgroundColor: colors.brandTint },
  title: { fontFamily: fonts.bold, fontSize: fontSize.title, color: colors.brandDark },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22, color: colors.muted },
})
