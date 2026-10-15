import Placeholder from '../../components/Placeholder'

export default function Scan() {
  return (
    <Placeholder
      title="Scan product"
      figma="07 Scan product · 17 Camera permission denied"
      owner="Ryan"
      links={[
        { label: 'Choose barcode photo', href: '/lookup/review' },
        { label: 'Enter barcode manually', href: '/lookup/manual' },
      ]}
    />
  )
}
