import { useLocalSearchParams } from 'expo-router'
import Placeholder from '../../components/Placeholder'

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return (
    <Placeholder
      title={`Product details: ${id}`}
      figma="06 Product details"
      owner="Christine"
      back={{ label: 'Shop', href: '/shop' }}
      links={[
        { label: 'Compare alternatives', href: `/compare/${id}` },
        { label: 'Cart', href: '/cart' },
      ]}
    />
  )
}
