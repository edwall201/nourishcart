import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'
import type { Product } from '../types'

type Props = {
  label: string // "TOFU", "SEITAN"
  bodyColor: string
  width: number
  height: number
  lidHeight: number
  labelSize: number
  labelTop: number // measured from the top of the package
  subSize: number
  subTop: number
}

// Product package illustration from Figma: rounded body with a green lid,
// product name and demo label. Sizes differ per screen, so pass Figma values.
export default function PackageArt({
  label,
  bodyColor,
  width,
  height,
  lidHeight,
  labelSize,
  labelTop,
  subSize,
  subTop,
}: Props) {
  return (
    <View style={[styles.body, { width, height, backgroundColor: bodyColor }]}>
      <View style={[styles.lid, { height: lidHeight }]} />
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={[styles.label, { top: labelTop, fontSize: Math.min(labelSize, (width - 8) / (Math.max(label.length, 1) * 0.95)) }]}>{label}</Text>
      <Text style={[styles.sub, { top: subTop, fontSize: subSize }]}>DEMO PRODUCT</Text>
    </View>
  )
}

// Demo artwork per sample product (until real product images come from Spoonacular).
export function packageLook(product: Product) {
  const labels: Record<string, string> = {
    tofu: 'TOFU',
    seitan: 'SEITAN',
    tempeh: 'TEMPEH',
    edamame: 'EDAMAME',
    lentils: 'LENTILS',
    chickpeas: 'CHICKPEAS',
    'black-beans': 'BEANS',
    oats: 'OATS',
    'brown-rice': 'RICE',
    quinoa: 'QUINOA',
    'trail-mix': 'TRAIL MIX',
    beef: 'BEEF',
    chicken: 'CHICKEN',
  }
  const warmPackage = !product.diet.includes('vegan')

  return {
    label: labels[product.id] ?? 'GROCERIES',
    bodyColor: warmPackage ? colors.accent : colors.packageWhite,
    background: warmPackage ? colors.accentSoft : colors.brandTint,
  }
}

const styles = StyleSheet.create({
  body: {
    borderRadius: 10,
  },
  lid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderRadius: 5,
    backgroundColor: colors.brand,
  },
  label: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 3,
    textAlign: 'center',
    fontFamily: fonts.bold,
    color: colors.brandDark,
  },
  sub: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: fonts.regular,
    color: colors.brand,
  },
})
