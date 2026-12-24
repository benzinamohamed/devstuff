import { StatusBar } from "expo-status-bar"
import React, { useEffect } from "react"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { Provider } from "react-redux"
import { RootNavigator } from "./src/navigation/RootNavigator"
import { hydrateAuth } from "./src/store/authSlice"
import { hydrateCart } from "./src/store/cartSlice"
import { loadCatalog } from "./src/store/catalogSlice"
import { store } from "./src/store"
import { useAppDispatch } from "./src/store/hooks"

const AppBootstrap = () => {
  const dispatch = useAppDispatch()

  useEffect(() => {
    dispatch(loadCatalog())
    dispatch(hydrateCart())
    dispatch(hydrateAuth())
  }, [dispatch])

  return (
    <>
      <StatusBar style="dark" />
      <RootNavigator />
    </>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <AppBootstrap />
      </Provider>
    </SafeAreaProvider>
  )
}
