import Placeholder from '../../components/Placeholder'

export default function LookupResult() {
  return (
    <Placeholder
      title="Scan result"
      figma="09 Scan result"
      owner="Ryan"
      back={{ label: 'Scan', href: '/scan' }}
      links={[
        { label: 'View product details', href: '/product/tofu' },
      ]}
    />
  )
}
