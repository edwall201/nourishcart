import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizeBarcode } from './barcode'

export type BarcodeMatch = {
  barcode: string
  product_id: string
  package_name: string
  source_product_id: number
  source_query: string
  match_type: 'related_food'
}

export async function lookupBarcode(client: SupabaseClient, value: string, signal: AbortSignal): Promise<BarcodeMatch | null> {
  const barcode = normalizeBarcode(value)
  if (!barcode) throw new Error('Enter a valid product barcode.')
  const { data, error } = await client.from('product_barcodes')
    .select('barcode, product_id, package_name, source_product_id, source_query, match_type')
    .eq('barcode', barcode)
    .abortSignal(signal)
    .maybeSingle()
  if (error) throw new Error('Unable to look up this barcode. Check your connection and try again.')
  return data as BarcodeMatch | null
}
