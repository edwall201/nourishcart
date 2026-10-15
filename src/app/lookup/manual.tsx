import Placeholder from '../../components/Placeholder'

export default function LookupManual() {
  return (
    <Placeholder
      title="Manual barcode entry"
      figma="19 Manual barcode entry"
      owner="Ryan"
      back={{ label: 'Scan', href: '/scan' }}
      links={[
        { label: 'Look up product', href: '/lookup/result' },
        { label: 'Unknown barcode', href: '/lookup/not-found' },
      ]}
    />
  )
}
