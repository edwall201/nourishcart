export async function readRows<T>(table: string, filters: Record<string, string>, signal: AbortSignal): Promise<T[]> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Product search is not configured. Please try again later.')
  const params = new URLSearchParams({ select: '*', ...filters })
  const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${table}?${params}`, {
    headers: { apikey: key }, signal,
  })
  if (!response.ok) throw new Error('Could not load products. Please try again.')
  return response.json()
}

