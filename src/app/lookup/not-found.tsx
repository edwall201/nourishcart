import { router, useLocalSearchParams } from 'expo-router'
import Button from '../../components/Button'
import LookupMessage from '../../components/LookupMessage'
import Screen from '../../components/Screen'
import { normalizeBarcode } from '../../lib/barcode'

export default function LookupNotFound() {
  const { barcode: raw } = useLocalSearchParams<{ barcode?: string | string[] }>()
  const barcode = typeof raw === 'string' ? normalizeBarcode(raw) : null
  return (
    <Screen back={{ label: 'Scan', href: '/scan' }}>
      <LookupMessage title="Product not found">
        {barcode ? `Barcode ${barcode} is not in our demonstration catalog.` : 'No product barcode was provided.'} Live product lookup is not connected yet. Check the digits or try another product.
      </LookupMessage>
      <Button title="Scan again" onPress={() => router.dismissTo('/scan')} />
      <Button title="Enter barcode manually" variant="secondary" onPress={() => router.replace('/lookup/manual')} />
    </Screen>
  )
}
