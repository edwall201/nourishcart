/// <reference types="node" />
import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { isGeoapifyConfigured, reverseGeocode, searchAddresses } from '../src/lib/geoapify'

const originalFetch = globalThis.fetch
const originalKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY
beforeEach(() => { process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY = 'test-client-key' })
afterEach(() => {
  globalThis.fetch = originalFetch
  if (originalKey === undefined) delete process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY
  else process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY = originalKey
})

function respond(body: unknown, status = 200) {
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status })
}

test('missing key makes no network call and allows the caller to offer manual entry', async () => {
  delete process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY
  assert.equal(isGeoapifyConfigured(), false)
  globalThis.fetch = async () => { throw new Error('must not fetch') }
  await assert.rejects(searchAddresses('Durham'), /unavailable.*manually/)
})

test('queries shorter than three characters do not call Geoapify', async () => {
  globalThis.fetch = async () => { throw new Error('must not fetch') }
  assert.deepEqual(await searchAddresses(' a '), [])
})

test('autocomplete encodes input and normalizes valid, unique addresses', async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input))
    assert.equal(url.origin, 'https://api.geoapify.com')
    assert.equal(url.pathname, '/v1/geocode/autocomplete')
    assert.equal(url.searchParams.get('text'), '123 Main & 2nd, Durham')
    assert.equal(url.searchParams.get('apiKey'), 'test-client-key')
    assert.equal(url.searchParams.get('format'), 'json')
    assert.equal(url.searchParams.get('limit'), '5')
    return new Response(JSON.stringify({ results: [
      { formatted: '123 Main St, Durham', lat: 35.99, lon: -78.9 },
      { formatted: '123 Main St, Durham', lat: 35.99, lon: -78.9 },
      { formatted: '', lat: 35, lon: -78 },
      { formatted: 'Invalid latitude', lat: 91, lon: 0 },
      { formatted: 'Invalid longitude', lat: 0, lon: -181 },
      { formatted: 'Missing coordinates' },
      { formatted: 'Wrong type', lat: '35', lon: -78 },
      null,
    ] }))
  }
  assert.deepEqual(await searchAddresses(' 123 Main & 2nd, Durham '), [
    { address: '123 Main St, Durham', latitude: 35.99, longitude: -78.9 },
  ])
})

test('reverse geocoding sends latitude and longitude in the correct order', async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input))
    assert.equal(url.pathname, '/v1/geocode/reverse')
    assert.equal(url.searchParams.get('lat'), '35.99')
    assert.equal(url.searchParams.get('lon'), '-78.9')
    return new Response(JSON.stringify({ results: [{ formatted: 'Durham, NC', lat: 35.99, lon: -78.9 }] }))
  }
  assert.equal((await reverseGeocode({ latitude: 35.99, longitude: -78.9 })).address, 'Durham, NC')
})

test('empty results preserve the manual entry path', async () => {
  respond({ results: [] })
  assert.deepEqual(await searchAddresses('Unknown'), [])
  await assert.rejects(reverseGeocode({ latitude: 0, longitude: 0 }), /No address found.*manually/)
})

test('malformed response and invalid JSON produce safe errors', async () => {
  respond({ unexpected: true })
  await assert.rejects(searchAddresses('Durham'), /unexpected response/)
  globalThis.fetch = async () => new Response('not-json')
  await assert.rejects(searchAddresses('Durham'), /unexpected response/)
})

test('rate limits and authentication errors never expose the upstream body/key', async () => {
  respond({ message: 'secret provider response' }, 429)
  await assert.rejects(searchAddresses('Durham'), /busy.*manually/)
  respond({ message: 'secret provider response' }, 403)
  await assert.rejects(searchAddresses('Durham'), /unavailable.*manually/)
  globalThis.fetch = async () => { throw new Error('https://example.com/?apiKey=secret') }
  await assert.rejects(searchAddresses('Durham'), /Couldn’t connect to address lookup/)
})

test('pre-aborted and in-flight requests are cancelled', async () => {
  const controller = new AbortController()
  controller.abort()
  globalThis.fetch = async () => { throw new Error('must not fetch') }
  await assert.rejects(searchAddresses('Durham', controller.signal), { name: 'AbortError' })

  const active = new AbortController()
  globalThis.fetch = async (_input, options) => new Promise((_resolve, reject) => {
    options?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  })
  const pending = searchAddresses('Durham', active.signal)
  active.abort()
  await assert.rejects(pending, { name: 'AbortError' })
})

test('requests time out with a recoverable message', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  globalThis.fetch = async (_input, options) => new Promise((_resolve, reject) => {
    options?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  })
  const pending = searchAddresses('Durham')
  t.mock.timers.tick(10_000)
  await assert.rejects(pending, /timed out.*manually/)
})
