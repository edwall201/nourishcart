import Placeholder from '../../components/Placeholder'

export default function LookupReview() {
  return (
    <Placeholder
      title="Barcode photo review"
      figma="08 Barcode photo review"
      owner="Ryan"
      back={{ label: 'Scan', href: '/scan' }}
      links={[
        { label: 'Look up product', href: '/lookup/result' },
      ]}
    />
  )
}
