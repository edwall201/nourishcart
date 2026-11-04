// Design tokens from the Figma file (ECE590 Project).
export const colors = {
  // Greens
  brand: '#226347', // buttons, active chips, banner
  brandDark: '#173d32', // headings, scan panel
  brandSoft: '#dfe5da', // light callouts
  brandTint: '#e8f0e5', // welcome hero, tofu image bg

  // Neutrals
  background: '#f8f7f2', // screen background
  surface: '#ffffff', // cards, inputs, secondary buttons
  muted: '#65736b', // small gray-green labels
  border: '#e3e7e1',
  packageWhite: '#fbfaf0', // tofu package body

  // Accents
  accent: '#ddaa6c', // tan: seitan package, "Contains soy" note
  accentSoft: '#f0e6d6', // beige product image bg
} as const

// Inter, loaded in src/app/_layout.tsx. Use these instead of fontWeight —
// custom fonts need the weight-specific family on Android.
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const

export const radius = {
  sm: 8,
  md: 12,
  lg: 16, // buttons, image cards
  xl: 28, // hero card
  pill: 999,
} as const

export const fontSize = {
  caption: 12,
  body: 14,
  button: 16,
  title: 24,
  heading: 32,
} as const
