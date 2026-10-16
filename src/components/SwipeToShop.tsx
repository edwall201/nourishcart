import { router } from 'expo-router'
import { useMemo, type ReactNode } from 'react'
import { PanResponder, StyleSheet, View } from 'react-native'
import { completesRightSwipe, isRightSwipeIntent } from '../lib/swipe'

export function returnToShop() {
  // Pop to Shop when present; direct links fall back to replacing this screen.
  router.dismissTo('/shop')
}

export default function SwipeToShop({ children }: { children: ReactNode }) {
  const responder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, gesture) => isRightSwipeIntent(gesture.dx, gesture.dy),
    onPanResponderRelease: (_, gesture) => {
      if (completesRightSwipe(gesture.dx, gesture.dy, gesture.vx)) returnToShop()
    },
    onPanResponderTerminationRequest: () => false,
  }), [])

  return <View style={styles.container} {...responder.panHandlers}>{children}</View>
}

const styles = StyleSheet.create({ container: { flex: 1 } })
