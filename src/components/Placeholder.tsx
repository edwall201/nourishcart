import { router, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, fontSize, radius, spacing } from '../theme'
import type { BackTarget } from './BackLink'
import Button from './Button'
import Screen from './Screen'

type Props = {
  title: string
  figma: string // Figma frame numbers, e.g. "10 Cart"
  owner: 'Christine' | 'Keying' | 'Ryan' | 'Edward'
  back?: BackTarget
  right?: ReactNode // element at the top right of the title row, e.g. <CartButton />
  links?: { label: string; href: Href }[]
}

// Temporary screen body until the real UI is built from the Figma design.
export default function Placeholder({ title, figma, owner, back, right, links = [] }: Props) {
  return (
    <Screen back={back}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{title}</Text>
        {right}
      </View>
      <View style={styles.meta}>
        <Text style={styles.metaText}>Figma: {figma}</Text>
        <Text style={styles.metaText}>Owner: {owner}</Text>
      </View>
      {links.map((link) => (
        <Button
          key={link.label}
          title={link.label}
          variant="secondary"
          onPress={() => router.push(link.href)}
        />
      ))}
    </Screen>
  )
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flexShrink: 1,
    fontSize: fontSize.heading,
    fontFamily: fonts.bold,
    color: colors.brandDark,
  },
  meta: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  metaText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.caption,
    color: colors.muted,
  },
})
