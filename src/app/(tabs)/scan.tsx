import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from 'expo-camera'
import { launchImageLibraryAsync } from 'expo-image-picker'
import { router, useFocusEffect, useIsFocused } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Linking, Platform, StyleSheet, Text, View } from 'react-native'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import Screen from '../../components/Screen'
import { normalizeBarcode } from '../../lib/barcode'
import { colors, fonts, fontSize, radius, spacing } from '../../theme'

const barcodeScannerSettings: { barcodeTypes: BarcodeType[] } = { barcodeTypes: ['ean13', 'ean8', 'upc_a', 'itf14'] }

export default function Scan() {
  const [permission, requestPermission, refreshPermission] = useCameraPermissions()
  const focused = useIsFocused()
  const [completed, setCompleted] = useState(false)
  const [appState, setAppState] = useState(AppState.currentState ?? 'active')
  const [torch, setTorch] = useState(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cameraError, setCameraError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false)
  const pickingPhoto = useRef(false)
  const scanned = useRef(false)

  useFocusEffect(useCallback(() => {
    scanned.current = false
    setCompleted(false)
    setTorch(false)
    setReady(false)
    setCameraError(false)
    setError(null)
    refreshPermission().catch(() => setError('Unable to check camera access. Please try again.'))
    return () => { scanned.current = true }
  }, [refreshPermission]))

  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      setAppState(next)
      // iOS permission dialogs temporarily make the app inactive. Keep the
      // same camera view and its readiness through that transition.
      if (next === 'background') setReady(false)
      if (next !== 'active') setTorch(false)
      if (next === 'active') {
        refreshPermission().catch(() => setError('Unable to check camera access. Please try again.'))
      }
    })
    return () => subscription.remove()
  }, [refreshPermission])

  async function enableCamera() {
    setBusy(true)
    setError(null)
    try {
      if (permission?.canAskAgain === false) await Linking.openSettings()
      else {
        const result = await requestPermission()
        if (!result.granted) {
          setError(result.canAskAgain
            ? 'Camera access was not allowed. Tap Allow camera to try again.'
            : 'Camera access is off. Open device Settings and enable Camera for this app, then return here.')
        }
      }
    } catch {
      setError('Unable to open camera permissions. You can enter a barcode manually below.')
    } finally {
      setBusy(false)
    }
  }

  async function chooseBarcodePhoto() {
    if (pickingPhoto.current || scanned.current || !focused) return
    // Pause live scanning before opening the picker so a camera callback cannot
    // navigate away while the user is choosing a photo.
    pickingPhoto.current = true
    setPhotoPickerOpen(true)
    setTorch(false)
    setReady(false)
    setError(null)
    try {
      // The system photo picker grants access to the selected image; it does
      // not need camera permission or access to the entire photo library.
      const result = await launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        allowsMultipleSelection: false,
        quality: 1,
      })
      if (result.canceled || scanned.current) return
      const photoUri = result.assets[0]?.uri
      if (!photoUri) {
        setError('That photo could not be opened. Please choose another photo.')
        return
      }
      scanned.current = true
      setCompleted(true)
      router.push({ pathname: '/lookup/review', params: { photoUri } })
    } catch {
      if (!scanned.current) setError('Unable to open your photos. Please try again or enter the barcode manually.')
    } finally {
      pickingPhoto.current = false
      setPhotoPickerOpen(false)
    }
  }

  function handleBarcode({ data }: BarcodeScanningResult) {
    if (scanned.current || pickingPhoto.current || !focused || !ready || appState !== 'active') return
    const barcode = normalizeBarcode(data)
    if (!barcode) {
      setError('That barcode could not be read as a product code. Try again or enter the number manually.')
      return
    }
    // Native callbacks can arrive more than once before React renders again.
    scanned.current = true
    setCompleted(true)
    setReady(false)
    router.push({ pathname: '/lookup/result', params: { barcode } })
  }

  const cameraMounted = Platform.OS !== 'web' && focused && appState !== 'background' && permission?.granted && !completed && !cameraError && !photoPickerOpen

  useEffect(() => {
    if (!cameraMounted || appState !== 'active' || ready) return
    const timeout = setTimeout(() => {
      setCameraError(true)
      setError('The camera did not finish starting. Try camera again. If this continues, close and reopen the app and check its Camera permission in device Settings.')
    }, 12_000)
    return () => clearTimeout(timeout)
  }, [cameraMounted, appState, ready, attempt])

  function restartCamera() {
    setCameraError(false)
    setError(null)
    setReady(false)
    setTorch(false)
    setAttempt(value => value + 1)
  }

  return (
    <Screen>
      <Text style={styles.title}>Scan product</Text>
      <Text style={styles.body}>Find a packaged product by scanning its barcode.</Text>
      {Platform.OS === 'web' ? (
        <LookupMessage title="Scan on your phone">Open NourishCart in Expo Go on iOS or Android to scan a product. You can also enter a barcode below.</LookupMessage>
      ) : !permission ? (
        <>
          <View style={styles.loading}><ActivityIndicator color={colors.brand} /><Text style={styles.body}>Checking camera access…</Text></View>
          {error && <Button title="Retry camera access" onPress={() => {
            setError(null)
            refreshPermission().catch(() => setError('Unable to check camera access. Close and reopen Expo Go, then try again.'))
          }} />}
        </>
      ) : !permission.granted ? (
        <>
          <LookupMessage title={permission.canAskAgain ? 'Allow camera access' : 'Camera access is off'}>
            {permission.canAskAgain
              ? 'NourishCart uses your back camera to read product barcodes. Allow camera access to start scanning.'
              : 'Open device Settings and enable Camera for this app, then return here to scan.'}
          </LookupMessage>
          <Button title={busy ? 'Opening…' : permission.canAskAgain ? 'Allow camera' : 'Open settings'} onPress={enableCamera} disabled={busy} />
        </>
      ) : cameraError ? (
        <>
          <LookupMessage title="Camera unavailable">The camera could not start. Close other apps using the camera and try again, or enter a barcode manually.</LookupMessage>
          <Button title="Try camera again" onPress={restartCamera} />
        </>
      ) : (
        <>
          <View style={styles.preview} collapsable={false}>
            {cameraMounted && <CameraView
              key={attempt}
              style={styles.camera}
              facing="back"
              active={appState === 'active'}
              autofocus="on"
              enableTorch={torch}
              barcodeScannerSettings={barcodeScannerSettings}
              onBarcodeScanned={handleBarcode}
              onCameraReady={() => setReady(true)}
              onMountError={({ message }) => {
                setCameraError(true)
                setReady(false)
                setTorch(false)
                setError(message || 'The camera could not start. Check Camera access for this app in device Settings.')
              }}
            />}
            <View pointerEvents="none" style={styles.overlay}>
              <View style={styles.frame} />
              <Text style={styles.hint}>{ready ? 'Hold the barcode steady in view' : 'Starting camera…'}</Text>
            </View>
          </View>
          <Button title={torch ? 'Turn flashlight off' : 'Turn flashlight on'} variant="secondary" disabled={!ready} onPress={() => setTorch(value => !value)} />
          <Text style={styles.body}>Use good lighting and keep the full barcode visible. Scanning starts automatically.</Text>
        </>
      )}
      {error && <Text accessibilityRole="alert" style={styles.body}>{error}</Text>}
      {Platform.OS !== 'web' && <Button title={photoPickerOpen ? 'Opening photos…' : 'Choose barcode photo'} variant="secondary" onPress={chooseBarcodePhoto} disabled={photoPickerOpen || busy || completed} />}
      <Button title="Enter barcode manually" variant="secondary" disabled={photoPickerOpen} onPress={() => router.push('/lookup/manual')} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: fontSize.heading, color: colors.brandDark },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22, color: colors.muted },
  loading: { padding: spacing.xl, gap: spacing.md, alignItems: 'center' },
  preview: { height: 340, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.brandDark },
  camera: { flex: 1, width: '100%' },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center', gap: spacing.xl, padding: spacing.xl },
  frame: { width: '100%', height: 150, borderWidth: 3, borderRadius: radius.lg, borderColor: colors.surface },
  hint: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.surface, backgroundColor: colors.brandDark, padding: spacing.sm, borderRadius: radius.sm },
})
