import { Tabs } from 'expo-router'
import { StyleSheet, Text, type ColorValue } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts } from '../../theme'

// Figma draws the tab icons as text glyphs at 22 pt. Some glyphs render small,
// so `size` can enlarge one while the fixed line height keeps the tab layout unchanged.
function tabIcon(glyph: string, size = 22) {
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={[styles.icon, { color, fontSize: size }]}>{glyph}</Text>
  }
  return TabIcon
}

export default function TabLayout() {
  const insets = useSafeAreaInsets()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarActiveBackgroundColor: colors.brandTint, // 84 × 56 rounded highlight
        tabBarStyle: {
          height: 12 + 56 + insets.bottom,
          paddingTop: 12,
          backgroundColor: colors.surface,
          borderTopColor: colors.brandSoft,
        },
        tabBarItemStyle: {
          height: 56,
          borderRadius: 14,
          overflow: 'hidden',
          marginHorizontal: 7,
        },
        tabBarLabelStyle: { fontFamily: fonts.regular, fontSize: 11 },
      }}
    >
      <Tabs.Screen name="shop" options={{ title: 'Shop', tabBarIcon: tabIcon('⌂') }} />
      <Tabs.Screen name="scan" options={{ title: 'Scan', tabBarIcon: tabIcon('▥') }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: tabIcon('≡', 32) }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('○') }} />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  icon: {
    fontFamily: fonts.regular,
    fontSize: 22,
    lineHeight: 27,
  },
})
