import { useFocusEffect } from 'expo-router'
import * as ScreenOrientation from 'expo-screen-orientation'
import { useCallback, useState } from 'react'
import { Platform, useWindowDimensions } from 'react-native'

// Course pattern: unlock, query the initial orientation, listen, and unsubscribe.
export function useScreenOrientation(allowed: boolean) {
  const { width, height } = useWindowDimensions()
  const [orientation, setOrientation] = useState(ScreenOrientation.Orientation.UNKNOWN)
  const [error, setError] = useState<string | null>(null)

  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web') return
    let active = true
    const subscription = ScreenOrientation.addOrientationChangeListener((event) => {
      if (active) setOrientation(event.orientationInfo.orientation)
    })
    async function initialize() {
      try {
        if (allowed) await ScreenOrientation.unlockAsync()
        else await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)
        if (!active) return
        const initial = await ScreenOrientation.getOrientationAsync()
        if (active) { setOrientation(initial); setError(null) }
      } catch {
        if (active) setError('Screen rotation is unavailable. You can still swipe the table to compare products.')
      }
    }
    const initialization = initialize()
    return () => {
      active = false
      ScreenOrientation.removeOrientationChangeListener(subscription)
      // Queue restoration after initialization so a quick exit cannot leave rotation unlocked.
      void initialization.then(() => ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)).catch(() => {})
    }
  }, [allowed]))

  const isLandscape = orientation === ScreenOrientation.Orientation.UNKNOWN || Platform.OS === 'web'
    ? width > height
    : orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT || orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT
  return [isLandscape, error] as const
}
