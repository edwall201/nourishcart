export type Coordinates = { latitude: number; longitude: number }

export type AddressSuggestion = Coordinates & { address: string }

const REQUEST_TIMEOUT_MS = 10_000
class AddressLookupError extends Error {}

export function isGeoapifyConfigured(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY?.trim())
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

export function abortError(): Error {
  const error = new Error('Request cancelled')
  error.name = 'AbortError'
  return error
}

function parseAddresses(data: unknown): AddressSuggestion[] {
  if (!data || typeof data !== 'object' || !('results' in data) || !Array.isArray(data.results)) {
    throw new AddressLookupError('Address lookup returned an unexpected response. Enter your address manually.')
  }
  const addresses: AddressSuggestion[] = []
  for (const result of data.results) {
    if (!result || typeof result !== 'object') continue
    const { formatted, lat, lon } = result
    if (typeof formatted !== 'string' || !formatted.trim() ||
      typeof lat !== 'number' || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
      typeof lon !== 'number' || !Number.isFinite(lon) || Math.abs(lon) > 180) continue
    if (!addresses.some((item) => item.address === formatted.trim())) {
      addresses.push({ address: formatted.trim(), latitude: lat, longitude: lon })
    }
  }
  return addresses
}

async function requestAddresses(
  endpoint: 'autocomplete' | 'reverse',
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<AddressSuggestion[]> {
  const apiKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY?.trim()
  if (!apiKey) throw new Error('Address lookup is unavailable. Enter your address manually.')
  if (signal?.aborted) throw abortError()

  const controller = new AbortController()
  let timedOut = false
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel)
  const timeout = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)
  try {
    const query = new URLSearchParams({ ...params, format: 'json', lang: 'en', apiKey })
    const response = await fetch(`https://api.geoapify.com/v1/geocode/${endpoint}?${query}`, {
      signal: controller.signal,
    })
    if (!response.ok) {
      if (response.status === 429) {
        throw new AddressLookupError('Address lookup is busy. Try again later or enter your address manually.')
      }
      throw new AddressLookupError('Address lookup is unavailable. Enter your address manually.')
    }
    return parseAddresses(await response.json())
  } catch (error) {
    if (signal?.aborted) throw abortError()
    if (timedOut) throw new Error('Address lookup timed out. Try again or enter your address manually.')
    // Do not expose upstream bodies or request URLs containing the API key.
    if (error instanceof SyntaxError) {
      throw new Error('Address lookup returned an unexpected response. Enter your address manually.')
    }
    if (error instanceof AddressLookupError) throw error
    throw new Error('Couldn’t connect to address lookup. Check your connection or enter your address manually.')
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', cancel)
  }
}

export async function searchAddresses(text: string, signal?: AbortSignal): Promise<AddressSuggestion[]> {
  if (text.trim().length < 3) return []
  return requestAddresses('autocomplete', { text: text.trim(), limit: '5' }, signal)
}

export async function reverseGeocode(coords: Coordinates, signal?: AbortSignal): Promise<AddressSuggestion> {
  const results = await requestAddresses('reverse', {
    lat: String(coords.latitude), lon: String(coords.longitude), limit: '1',
  }, signal)
  if (!results[0]) throw new Error('No address found at this location. Enter your address manually.')
  return results[0]
}
