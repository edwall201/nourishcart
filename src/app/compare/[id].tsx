import { useLocalSearchParams } from 'expo-router'
import Placeholder from '../../components/Placeholder'

export default function Compare() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return (
    <Placeholder
      title="Compare alternatives"
      figma="20 Compare alternatives"
      owner="Christine"
      back={{ label: 'Product details', href: `/product/${id}` }}
    />
  )
}
