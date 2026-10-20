import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { CartProvider } from '../state/cart'
import { OrdersProvider } from '../state/orders'
import { FiltersProvider } from '../state/filters'
import { colors } from '../theme'

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold })
  if (!fontsLoaded) return null

  return (
    <CartProvider>
      <OrdersProvider>
        <FiltersProvider>
          <StatusBar style="dark" />
          {/* Figma uses in-content titles and "‹ Back" links, so native headers are hidden. */}
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="filters" options={{ presentation: 'modal' }} />
            <Stack.Screen name="order-confirmation" options={{ gestureEnabled: false }} />
          </Stack>
        </FiltersProvider>
      </OrdersProvider>
    </CartProvider>
  )
}
