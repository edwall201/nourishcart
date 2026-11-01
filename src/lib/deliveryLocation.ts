import type * as ExpoLocation from 'expo-location'
import { abortError, type Coordinates } from './geoapify'

type LocationProvider = Pick<typeof ExpoLocation,
  'Accuracy' | 'getForegroundPermissionsAsync' | 'requestForegroundPermissionsAsync' |
  'hasServicesEnabledAsync' | 'watchPositionAsync'>

export class LocationPermissionError extends Error {
  constructor(public canAskAgain: boolean) {
    super(canAskAgain
      ? 'Location permission was denied. You can try again or enter your address manually.'
      : 'Location access is blocked. Enable it in Settings or enter your address manually.')
  }
}

// Subscribe only until the first fix, then stop. Cancellation/timeout also stops the subscription.
export async function getDeliveryCoordinates(
  provider: LocationProvider,
  signal: AbortSignal,
): Promise<Coordinates> {
  const checkCancelled = () => { if (signal.aborted) throw abortError() }
  checkCancelled()
  let permission = await provider.getForegroundPermissionsAsync()
  checkCancelled()
  if (!permission.granted && permission.canAskAgain) {
    permission = await provider.requestForegroundPermissionsAsync()
    checkCancelled()
  }
  if (!permission.granted) throw new LocationPermissionError(permission.canAskAgain)
  const enabled = await provider.hasServicesEnabledAsync()
  checkCancelled()
  if (!enabled) throw new Error('Location services are turned off. Enable them or enter your address manually.')

  return new Promise((resolve, reject) => {
    let subscription: ExpoLocation.LocationSubscription | undefined
    let settled = false
    const finish = (coords?: Coordinates, error?: Error) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      signal.removeEventListener('abort', cancel)
      subscription?.remove()
      if (coords) resolve(coords)
      else reject(error)
    }
    const cancel = () => finish(undefined, abortError())
    const timeout = setTimeout(() => finish(undefined,
      new Error('Couldn’t get your location in time. Try again or enter your address manually.')), 15_000)
    signal.addEventListener('abort', cancel)
    if (signal.aborted) { cancel(); return }

    provider.watchPositionAsync({ accuracy: provider.Accuracy.High }, ({ coords }) => {
      if (!Number.isFinite(coords.latitude) || Math.abs(coords.latitude) > 90 ||
        !Number.isFinite(coords.longitude) || Math.abs(coords.longitude) > 180) {
        finish(undefined, new Error('Couldn’t determine your location. Enter your address manually.'))
      } else finish({ latitude: coords.latitude, longitude: coords.longitude })
    }, () => finish(undefined, new Error('Couldn’t determine your location. Try again or enter your address manually.')))
      .then((watch) => {
        if (settled) watch.remove()
        else subscription = watch
      })
      .catch(() => finish(undefined,
        new Error('Couldn’t determine your location. Try again or enter your address manually.')))
  })
}
