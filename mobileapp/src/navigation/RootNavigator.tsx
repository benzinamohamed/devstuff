import { Feather } from "@expo/vector-icons"
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs"
import { DefaultTheme, NavigationContainer } from "@react-navigation/native"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import { BlurView } from "expo-blur"
import React from "react"
import { Platform, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { AccountScreen } from "../screens/AccountScreen"
import { BagScreen } from "../screens/BagScreen"
import { CheckoutScreen } from "../screens/CheckoutScreen"
import { HomeScreen } from "../screens/HomeScreen"
import { ProductDetailScreen } from "../screens/ProductDetailScreen"
import { ShopScreen } from "../screens/ShopScreen"
import { useAppSelector } from "../store/hooks"
import { colors } from "../theme"

const Tab = createBottomTabNavigator()
const Stack = createNativeStackNavigator()

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.bg,
    text: colors.ink,
    border: colors.line,
    primary: colors.ink,
  },
}

const GlassyDockBackground = () => (
  <View style={styles.glassOuter}>
    <BlurView
      intensity={75}
      tint="light"
      style={StyleSheet.absoluteFill}
    />
    <View style={styles.glassTint} />
  </View>
)

const MainTabs = () => {
  const insets = useSafeAreaInsets()
  const bagCount = useAppSelector(s =>
    (s.cart.cart?.items || []).reduce((sum, i) => sum + Number(i.quantity || 0), 0)
  )

  const bottomOffset = Math.max(insets.bottom, 12)

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkSubtle,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "500",
          letterSpacing: 0.6,
          textTransform: "uppercase",
          marginBottom: 4,
        },
        tabBarStyle: {
          position: "absolute",
          left: 16,
          right: 16,
          bottom: bottomOffset,
          height: 64,
          borderRadius: 28,
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          paddingTop: 6,
          paddingBottom: 6,
          shadowColor: "#000000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.08,
          shadowRadius: 20,
        },
        tabBarBackground: () => <GlassyDockBackground />,
        tabBarIcon: ({ color, focused }) => {
          let iconName: keyof typeof Feather.glyphMap = "home"
          if (route.name === "Home") iconName = "home"
          else if (route.name === "Shop") iconName = "grid"
          else if (route.name === "Bag") iconName = "shopping-bag"
          else if (route.name === "Account") iconName = "user"

          return (
            <View style={styles.iconWrap}>
              <Feather
                name={iconName}
                size={20}
                color={focused ? colors.ink : color}
              />
              {route.name === "Bag" && bagCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {bagCount > 99 ? "99+" : bagCount}
                  </Text>
                </View>
              )}
            </View>
          )
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="Bag" component={BagScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  )
}

export const RootNavigator = () => (
  <NavigationContainer theme={navTheme}>
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
    </Stack.Navigator>
  </NavigationContainer>
)

const styles = StyleSheet.create({
  glassOuter: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...(Platform.OS === "web"
      ? ({
          backdropFilter: "blur(22px)",
          WebkitBackdropFilter: "blur(22px)",
        } as any)
      : {}),
  },
  glassTint: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.glassBg,
  },
  iconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -11,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: "600",
  },
})
