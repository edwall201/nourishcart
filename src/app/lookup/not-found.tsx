import Placeholder from '../../components/Placeholder'

export default function LookupNotFound() {
  return (
    <Placeholder
      title="Product not found"
      figma="18 Unknown barcode"
      owner="Ryan"
      back={{ label: 'Scan', href: '/scan' }}
      links={[
        { label: 'Enter barcode manually', href: '/lookup/manual' },
      ]}
    />
  )
}
