import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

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
// product name and "PLANT BASED". Sizes differ per screen, so pass Figma values.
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
      <Text style={[styles.label, { top: labelTop, fontSize: labelSize }]}>{label}</Text>
      <Text style={[styles.sub, { top: subTop, fontSize: subSize }]}>PLANT BASED</Text>
    </View>
  )
}

// Demo artwork per sample product (until real product images come from Spoonacular).
export function packageLook(productId: string) {
  return productId === 'seitan'
    ? { label: 'SEITAN', bodyColor: colors.accent, background: colors.accentSoft }
    : { label: 'TOFU', bodyColor: colors.packageWhite, background: colors.brandTint }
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
