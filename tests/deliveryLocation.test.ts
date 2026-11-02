/// <reference types="node" />
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getDeliveryCoordinates, LocationPermissionError } from '../src/lib/deliveryLocation'

type Provider = Parameters<typeof getDeliveryCoordinates>[0]
type PositionCallback = Parameters<Provider['watchPositionAsync']>[1]
type ErrorCallback = NonNullable<Parameters<Provider['watchPositionAsync']>[2]>

function fixture(options: { granted?: boolean; canAskAgain?: boolean; requestGranted?: boolean; enabled?: boolean } = {}) {
  let onPosition: PositionCallback
  let onError: ErrorCallback
  let removeCount = 0
  let permissionRequests = 0
  let watchCount = 0
  const permission = (granted: boolean) => ({ granted, canAskAgain: options.canAskAgain ?? true })
  // Minimal native-provider fixture: all runtime interaction is through this boundary.
  const provider = {
    Accuracy: { High: 4 },
    getForegroundPermissionsAsync: async () => permission(options.granted ?? true),
    requestForegroundPermissionsAsync: async () => {
      permissionRequests++
      return permission(options.requestGranted ?? false)
    },
    hasServicesEnabledAsync: async () => options.enabled ?? true,
    watchPositionAsync: async (_options: unknown, next: PositionCallback, error: ErrorCallback) => {
      watchCount++
      onPosition = next
      onError = error
      return { remove: () => { removeCount++ } }
    },
  } as unknown as Provider
  return {
    provider,
    emit: () => onPosition({
      coords: { latitude: 35.99, longitude: -78.9, altitude: null, accuracy: 10,
        altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now(),
    }),
    fail: () => onError('native error'),
    get removeCount() { return removeCount },
    get permissionRequests() { return permissionRequests },
    get watchCount() { return watchCount },
  }
}

// Flush permission/services/subscription promises without real timers.
async function flush() { for (let i = 0; i < 10; i++) await Promise.resolve() }

test('one position is returned and the native watcher stops immediately', async () => {
  const f = fixture()
  const pending = getDeliveryCoordinates(f.provider, new AbortController().signal)
  await flush()
  f.emit()
  assert.deepEqual(await pending, { latitude: 35.99, longitude: -78.9 })
  assert.equal(f.removeCount, 1)
  assert.equal(f.permissionRequests, 0)
})

test('permission is requested on demand and a grant proceeds to location', async () => {
  const f = fixture({ granted: false, requestGranted: true })
  const pending = getDeliveryCoordinates(f.provider, new AbortController().signal)
  await flush()
  f.emit()
  await pending
  assert.equal(f.permissionRequests, 1)
})

test('denied permission never starts location tracking', async () => {
  const f = fixture({ granted: false })
  await assert.rejects(getDeliveryCoordinates(f.provider, new AbortController().signal), (error: unknown) =>
    error instanceof LocationPermissionError && error.canAskAgain)
  assert.equal(f.watchCount, 0)
})

test('permanently blocked permission does not repeat the OS prompt', async () => {
  const f = fixture({ granted: false, canAskAgain: false })
  await assert.rejects(getDeliveryCoordinates(f.provider, new AbortController().signal), (error: unknown) =>
    error instanceof LocationPermissionError && !error.canAskAgain)
  assert.equal(f.permissionRequests, 0)
  assert.equal(f.watchCount, 0)
})

test('disabled device location services leave manual entry available', async () => {
  const f = fixture({ enabled: false })
  await assert.rejects(getDeliveryCoordinates(f.provider, new AbortController().signal), /turned off.*manually/)
  assert.equal(f.watchCount, 0)
})

test('cancellation removes the active watcher', async () => {
  const f = fixture()
  const controller = new AbortController()
  const pending = getDeliveryCoordinates(f.provider, controller.signal)
  await flush()
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(f.removeCount, 1)
})

test('late subscription setup is cleaned up after cancellation', async () => {
  const f = fixture()
  let attach: (watch: { remove: () => void }) => void = () => {}
  f.provider.watchPositionAsync = async () => new Promise((resolve) => { attach = resolve })
  const controller = new AbortController()
  const pending = getDeliveryCoordinates(f.provider, controller.signal)
  await flush()
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  let removed = false
  attach({ remove: () => { removed = true } })
  await flush()
  assert.equal(removed, true)
})

test('native errors stop tracking and show a recoverable message', async () => {
  const f = fixture()
  const pending = getDeliveryCoordinates(f.provider, new AbortController().signal)
  await flush()
  f.fail()
  await assert.rejects(pending, /Couldn’t determine.*manually/)
  assert.equal(f.removeCount, 1)
})

test('location timeout stops tracking', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const f = fixture()
  const pending = getDeliveryCoordinates(f.provider, new AbortController().signal)
  await flush()
  t.mock.timers.tick(15_000)
  await assert.rejects(pending, /in time.*manually/)
  assert.equal(f.removeCount, 1)
})
