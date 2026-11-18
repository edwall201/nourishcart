import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import Screen from '../../components/Screen'
import { colors, fonts, fontSize, radius } from '../../theme'

export default function LookupReview() {
  const { photoUri: photoParam } = useLocalSearchParams<{ photoUri?: string | string[] }>()
  const photoUri = typeof photoParam === 'string' ? photoParam : undefined
  const [failedUri, setFailedUri] = useState<string | null>(null)

  return (
    <Screen back={{ label: 'Scan', href: '/scan' }}>
      <Text style={styles.title}>Barcode photo</Text>
      {photoUri && failedUri !== photoUri ? (
        <>
          <View style={styles.preview}>
            <Image
              source={{ uri: photoUri }}
              style={styles.image}
              resizeMode="contain"
              accessible
              accessibilityLabel="Selected barcode photo"
              onError={() => setFailedUri(photoUri)}
            />
          </View>
          <Text style={styles.body}>Check that the full barcode and the numbers below it are clear. To choose a different photo, return to Scan.</Text>
          <LookupMessage title="Photo selected">Automatic barcode reading from photos is coming soon. For now, enter the numbers from your photo manually.</LookupMessage>
        </>
      ) : (
        <LookupMessage title={photoUri ? 'Photo unavailable' : 'No photo selected'}>
          Return to Scan and choose a barcode photo, or enter the barcode manually.
        </LookupMessage>
      )}
      <Button title="Enter barcode manually" onPress={() => router.push('/lookup/manual')} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: fontSize.heading, color: colors.brandDark },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22, color: colors.muted },
  preview: { height: 340, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface },
  image: { width: '100%', height: '100%' },
})
