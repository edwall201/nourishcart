import Placeholder from '../components/Placeholder'

export default function OrderConfirmation() {
  return (
    <Placeholder
      title="Order confirmation"
      figma="12 Order confirmation"
      owner="Edward"
      links={[
        { label: 'Track order', href: '/orders' },
        { label: 'Continue shopping', href: '/shop' },
      ]}
    />
  )
}
