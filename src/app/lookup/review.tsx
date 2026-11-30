import { router, useIsFocused, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import Screen from '../../components/Screen'
import { readBarcodePhoto } from '../../lib/readBarcodePhoto'
import { colors, fonts, fontSize, radius } from '../../theme'

type Reading =
  | { status: 'reading' | 'not-found' | 'multiple' | 'error' }
  | { status: 'found'; barcode: string }

export default function LookupReview() {
  const { photoUri: photoParam } = useLocalSearchParams<{ photoUri?: string | string[] }>()
  const photoUri = typeof photoParam === 'string' ? photoParam : undefined
  const focused = useIsFocused()
  const [failedUri, setFailedUri] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<(Reading & { photoUri: string; attempt: number }) | null>(null)
  const reading: Reading = result?.photoUri === photoUri && result?.attempt === attempt
    ? result
    : { status: 'reading' }

  useEffect(() => {
    if (!photoUri || !focused) return
    if (result?.photoUri === photoUri && result.attempt === attempt) return
    const controller = new AbortController()
    readBarcodePhoto(photoUri, controller.signal).then(barcodes => {
      if (controller.signal.aborted) return
      const next: Reading = barcodes.length === 1
        ? { status: 'found', barcode: barcodes[0] }
        : { status: barcodes.length ? 'multiple' : 'not-found' }
      setResult({ ...next, photoUri, attempt })
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ status: 'error', photoUri, attempt })
    })
    return () => controller.abort()
  }, [photoUri, attempt, focused, result])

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
          {reading.status === 'reading' ? (
            <View accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.brand} />
              <Text style={styles.body}>Reading barcode from photo…</Text>
            </View>
          ) : reading.status === 'found' ? (
            <>
              <LookupMessage title="Barcode found">{reading.barcode}. Check that this matches the number on your package.</LookupMessage>
              <Button title="Look up product" onPress={() => router.push({ pathname: '/lookup/result', params: { barcode: reading.barcode } })} />
            </>
          ) : (
            <>
              <LookupMessage title={reading.status === 'multiple' ? 'Multiple barcodes found' : reading.status === 'error' ? 'Unable to read photo' : 'No product barcode found'}>
                {reading.status === 'multiple'
                  ? 'Return to Scan and choose a photo showing just one product barcode.'
                  : reading.status === 'error'
                    ? 'The photo could not be processed. Try again, choose a different photo from Scan, or enter the barcode manually.'
                    : 'Use a clear, close-up photo with the full barcode visible and good lighting. Choose another photo from Scan, or enter the number manually.'}
              </LookupMessage>
              {reading.status !== 'multiple' && <Button title="Read photo again" variant="secondary" onPress={() => setAttempt(value => value + 1)} />}
            </>
          )}
        </>
      ) : (
        <LookupMessage title={photoUri ? 'Photo unavailable' : 'No photo selected'}>
          Return to Scan and choose a barcode photo, or enter the barcode manually.
        </LookupMessage>
      )}
      <Button title="Enter barcode manually" variant="secondary" onPress={() => router.push('/lookup/manual')} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: fontSize.heading, color: colors.brandDark },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22, color: colors.muted },
  preview: { height: 340, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface },
  image: { width: '100%', height: '100%' },
})
