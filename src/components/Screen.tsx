import type { ReactNode } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, spacing } from '../theme'
import BackLink, { type BackTarget } from './BackLink'

type Props = {
  children: ReactNode
  back?: BackTarget // "‹ Shop" style back link; omit on top-level screens
}

// Base layout for every screen: safe area, off-white background, Figma-style back link.
// Native headers are hidden app-wide, so screens draw their own titles.
export default function Screen({ children, back }: Props) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {back && <BackLink {...back} />}
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.md,
  },
})
