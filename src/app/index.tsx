import { router } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Button from '../components/Button'
import PackageArt from '../components/PackageArt'
import { colors, fonts, fontSize, radius } from '../theme'

// Figma 01 Welcome. Vertical gaps are taken from the 390×844 frame
// (status bar = top 47 pt there).
export default function Welcome() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>NourishCart</Text>

        <View style={styles.hero}>
          <View style={styles.tofu}>
            <PackageArt
              label="TOFU"
              bodyColor={colors.packageWhite}
              width={82.5}
              height={133}
              lidHeight={30.4}
              labelSize={17.3}
              labelTop={53}
              subSize={7.6}
              subTop={95}
            />
          </View>
          <View style={styles.seitan}>
            <PackageArt
              label="SEITAN"
              bodyColor={colors.accent}
              width={55}
              height={98}
              lidHeight={22.4}
              labelSize={11.5}
              labelTop={40.2}
              subSize={5}
              subTop={70.5}
            />
          </View>
        </View>

        <Text style={styles.title}>Groceries that</Text>
        <Text style={[styles.title, styles.titleSecondLine]}>fit your life.</Text>

        <Text style={[styles.subtitle, styles.subtitleFirstLine]}>
          Choose your preferences. Find your fit.
        </Text>
        <Text style={[styles.subtitle, styles.subtitleSecondLine]}>
          Shop with clear nutrition information.
        </Text>

        <View style={styles.cta}>
          <Button title="Build my dietary profile" onPress={() => router.push('/onboarding')} />
        </View>

        <Text style={styles.footer}>ECE 590 · Delivery prototype</Text>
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
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 24,
  },
  brand: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.brand,
  },
  hero: {
    marginTop: 50,
    height: 300,
    borderRadius: radius.xl,
    backgroundColor: colors.brandTint,
  },
  tofu: {
    position: 'absolute',
    left: 30 + 41.3,
    top: 50 + 30.4,
  },
  seitan: {
    position: 'absolute',
    left: 194,
    top: 106,
    width: 110,
    height: 140,
    borderRadius: radius.lg,
    backgroundColor: colors.accentSoft,
    paddingLeft: 27.5,
    paddingTop: 22.4,
  },
  title: {
    marginTop: 23,
    fontFamily: fonts.bold,
    fontSize: fontSize.heading,
    color: colors.brandDark,
  },
  titleSecondLine: {
    marginTop: 2,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.muted,
  },
  subtitleFirstLine: {
    marginTop: 19,
  },
  subtitleSecondLine: {
    marginTop: 8,
  },
  cta: {
    marginTop: 68,
  },
  footer: {
    marginTop: 29,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: fontSize.caption,
    color: colors.muted,
  },
})
