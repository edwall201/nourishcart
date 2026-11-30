import * as Location from 'expo-location'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Keyboard, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { getDeliveryCoordinates, LocationPermissionError } from '../lib/deliveryLocation'
import {
  isAbortError, isGeoapifyConfigured, reverseGeocode, searchAddresses,
  type AddressSuggestion, type Coordinates,
} from '../lib/geoapify'
import { colors, fonts } from '../theme'

type Props = {
  value: string
  onChange: (address: string, coordinates?: Coordinates) => void
}

export default function DeliveryAddressField({ value, onChange }: Props) {
  // Query is only set by user input, so selecting/filling an address does not trigger another search.
  const [query, setQuery] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [busy, setBusy] = useState<'search' | 'location' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const request = useRef<AbortController | null>(null)
  const configured = isGeoapifyConfigured()

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    if (!configured || query === null || query.trim().length < 3) return
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(async () => {
      setBusy('search')
      try {
        const results = await searchAddresses(query, controller.signal)
        if (controller.signal.aborted) return
        setSuggestions(results)
        setMessage(results.length === 0 ? 'No addresses found. Try a fuller address or enter it manually.' : null)
      } catch (error) {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setMessage(error instanceof Error ? error.message : 'Address search failed. Enter your address manually.')
        }
      } finally {
        if (!controller.signal.aborted) setBusy(null)
      }
    }, 400)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [configured, query])

  function cancelLookup() {
    request.current?.abort()
    request.current = null
    setQuery(null)
    setSuggestions([])
    setBusy(null)
    setMessage(null)
    setShowSettings(false)
  }

  function editAddress(text: string) {
    cancelLookup()
    onChange(text) // Editing invalidates any previously selected coordinates.
    setQuery(text)
  }

  function selectAddress(suggestion: AddressSuggestion) {
    cancelLookup()
    onChange(suggestion.address, { latitude: suggestion.latitude, longitude: suggestion.longitude })
    Keyboard.dismiss()
  }

  async function useLocation() {
    if (busy === 'location') { cancelLookup(); return }
    cancelLookup()
    if (!configured) return
    const controller = new AbortController()
    request.current = controller
    setBusy('location')
    Keyboard.dismiss()
    try {
      const coordinates = await getDeliveryCoordinates(Location, controller.signal)
      const result = await reverseGeocode(coordinates, controller.signal)
      if (controller.signal.aborted) return
      // Keep the device coordinates, rather than the nearest building's geocoding centroid.
      onChange(result.address, coordinates)
      setMessage('Address filled from your location. Check the street number and add any apartment or unit.')
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) return
      setShowSettings(error instanceof LocationPermissionError && !error.canAskAgain)
      setMessage(error instanceof Error ? error.message : 'Location lookup failed. Enter your address manually.')
    } finally {
      if (!controller.signal.aborted) setBusy(null)
    }
  }

  return (
    <View>
      <TextInput
        accessibilityLabel="Delivery address"
        style={styles.input}
        placeholder="Search for your address"
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={editAddress}
        autoComplete="street-address"
        textContentType="fullStreetAddress"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={cancelLookup}
      />
      {suggestions.length > 0 && (
        <View style={styles.suggestions}>
          <Text style={styles.suggestionsLabel}>Address suggestions</Text>
          {suggestions.map((suggestion) => (
            <Pressable key={suggestion.address} accessibilityRole="button"
              accessibilityLabel={`Use address ${suggestion.address}`}
              onPress={() => selectAddress(suggestion)} style={styles.suggestion}>
              <Text style={styles.address}>{suggestion.address}</Text>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" onPress={cancelLookup} style={styles.suggestion}>
            <Text style={styles.link}>Keep my typed address</Text>
          </Pressable>
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !configured }}
        disabled={!configured} onPress={useLocation}
        style={[styles.locationButton, !configured && styles.disabled]}>
        <Text style={styles.link}>{busy === 'location' ? 'Cancel location lookup' : 'Use my location'}</Text>
      </Pressable>
      {busy && (
        <View style={styles.loading} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={colors.brand} />
          <Text style={styles.note}>{busy === 'search' ? 'Searching addresses…' : 'Finding your delivery address…'}</Text>
        </View>
      )}
      <Text style={styles.note}>
        {configured
          ? 'Address search uses Geoapify. “Use my location” shares your coordinates with Geoapify to find an address. You can also type your full address manually.'
          : 'Address lookup is unavailable. Type your full delivery address manually.'}
      </Text>
      {message && <Text accessibilityLiveRegion="polite" style={styles.note}>{message}</Text>}
      {showSettings && (
        <Pressable accessibilityRole="button" style={styles.settingsButton} onPress={() => {
          Linking.openSettings().catch(() => setMessage('Open your device Settings to enable location access.'))
        }}>
          <Text style={styles.link}>Open settings</Text>
        </Pressable>
      )}
      {configured && <Text style={styles.attribution}>Powered by Geoapify · © OpenStreetMap contributors</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  input: { marginTop: 9, minHeight: 50, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1, borderColor: colors.brandSoft, backgroundColor: colors.surface,
    fontFamily: fonts.regular, fontSize: 15, color: colors.brandDark },
  suggestions: { marginTop: 8, borderWidth: 1, borderColor: colors.brandSoft, borderRadius: 12,
    overflow: 'hidden', backgroundColor: colors.surface },
  suggestionsLabel: { padding: 12, fontFamily: fonts.semibold, fontSize: 12, color: colors.muted },
  suggestion: { minHeight: 48, padding: 12, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.brandSoft },
  address: { fontFamily: fonts.regular, fontSize: 14, color: colors.brandDark },
  locationButton: { alignSelf: 'flex-start', marginTop: 12, minHeight: 44, justifyContent: 'center',
    paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.brandTint },
  disabled: { opacity: 0.5 },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.brandDark },
  note: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 8, flexShrink: 1 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  settingsButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  attribution: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted, marginTop: 8 },
})
