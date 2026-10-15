import Placeholder from '../../components/Placeholder'

export default function Profile() {
  return (
    <Placeholder
      title="Profile and preferences"
      figma="14 Profile and preferences"
      owner="Christine"
      links={[
        { label: 'Edit dietary preferences', href: '/onboarding' },
      ]}
    />
  )
}
