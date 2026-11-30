import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, spacing } from '../theme'
import BackLink, { type BackTarget } from './BackLink'

type Props = {
  children: ReactNode
  header?: ReactNode
  contentStyle?: StyleProp<ViewStyle>
  back?: BackTarget // "‹ Shop" style back link; omit on top-level screens
}

// Base layout for every screen: safe area, off-white background, Figma-style back link.
// Native headers are hidden app-wide, so screens draw their own titles.
export default function Screen({ children, back, header, contentStyle }: Props) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      {header && <View style={styles.header}>{header}</View>}
      <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {back && <BackLink {...back} />}
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.md },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.md,
  },
})
