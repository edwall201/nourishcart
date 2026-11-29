import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Alert, Platform } from 'react-native'

const RotationContext = createContext<boolean | null>(null)

// Rotation has no OS permission prompt; use a native confirmation once per app session.
export function RotationProvider({ children }: { children: ReactNode }) {
  const [allowed, setAllowed] = useState(false)
  const asked = useRef(false)

  useEffect(() => {
    const timer = setTimeout(() => {
    if (asked.current) return
    asked.current = true
    const title = 'Allow landscape comparison?'
    const message = 'Allow the comparison screen to rotate when you turn your phone? Other screens will stay upright.'
    if (Platform.OS === 'web') {
      setAllowed(window.confirm(`${title}\n\n${message}`))
      return
    }
    Alert.alert(title, message, [
      { text: 'Keep portrait', style: 'cancel', onPress: () => setAllowed(false) },
      { text: 'Allow', onPress: () => setAllowed(true) },
    ], { cancelable: false })
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  return <RotationContext.Provider value={allowed}>{children}</RotationContext.Provider>
}

export function useRotationAllowed() {
  const value = useContext(RotationContext)
  if (value === null) throw new Error('useRotationAllowed must be used inside RotationProvider')
  return value
}
