import AsyncStorage from "@react-native-async-storage/async-storage"
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit"
import {
  api,
  CartOrder,
  PaymentMethod,
  ShippingMethod,
} from "../services/api"
import type { RootState } from "./index"

const ORDER_ID_KEY = "aura_mobile_order_id"

interface CartState {
  orderId: string | null
  cart: CartOrder | null
  shippingMethods: ShippingMethod[]
  paymentMethods: PaymentMethod[]
  loading: boolean
  checkingOut: boolean
  lastOrder: CartOrder | null
  error: string | null
}

const initialState: CartState = {
  orderId: null,
  cart: null,
  shippingMethods: [],
  paymentMethods: [],
  loading: false,
  checkingOut: false,
  lastOrder: null,
  error: null,
}

export const hydrateCart = createAsyncThunk("cart/hydrate", async () => {
  const savedOrderId = await AsyncStorage.getItem(ORDER_ID_KEY)
  const [shippingMethods, paymentMethods] = await Promise.all([
    api.fetchShippingMethods(savedOrderId),
    api.fetchPaymentMethods(savedOrderId),
  ])
  let cart: CartOrder | null = null
  if (savedOrderId) {
    try {
      const fetched = await api.fetchCart(savedOrderId)
      if (fetched && fetched.draft !== false) {
        cart = fetched
      } else {
        await AsyncStorage.removeItem(ORDER_ID_KEY)
      }
    } catch {
      await AsyncStorage.removeItem(ORDER_ID_KEY)
    }
  }
  return {
    orderId: cart?.id || null,
    cart,
    shippingMethods: Array.isArray(shippingMethods) ? shippingMethods : [],
    paymentMethods: Array.isArray(paymentMethods) ? paymentMethods : [],
  }
})

export const addToBag = createAsyncThunk<
  CartOrder,
  { product_id: string; quantity?: number },
  { state: RootState }
>("cart/addItem", async ({ product_id, quantity = 1 }, { getState }) => {
  const existingOrderId = getState().cart.orderId
  const cart = await api.addCartItem(existingOrderId, { product_id, quantity })
  if (cart?.id) {
    await AsyncStorage.setItem(ORDER_ID_KEY, cart.id)
  }
  return cart
})

export const setItemQuantity = createAsyncThunk<
  CartOrder,
  { itemId: string; quantity: number },
  { state: RootState }
>("cart/setQuantity", async ({ itemId, quantity }, { getState }) => {
  const orderId = getState().cart.orderId
  if (!orderId) throw new Error("No active cart")
  if (quantity <= 0) {
    return api.deleteCartItem(orderId, itemId)
  }
  return api.updateCartItem(orderId, itemId, quantity)
})

export const removeFromBag = createAsyncThunk<
  CartOrder,
  string,
  { state: RootState }
>("cart/removeItem", async (itemId, { getState }) => {
  const orderId = getState().cart.orderId
  if (!orderId) throw new Error("No active cart")
  return api.deleteCartItem(orderId, itemId)
})

export const submitCheckout = createAsyncThunk<
  CartOrder,
  {
    email: string
    first_name: string
    last_name: string
    mobile: string
    shipping_method_id: string
    payment_method_id: string
    shipping_address: Record<string, any>
    billing_address: Record<string, any>
    comments?: string
  },
  { state: RootState }
>("cart/checkout", async (payload, { getState }) => {
  const orderId = getState().cart.orderId
  if (!orderId) throw new Error("Your bag is empty")
  await api.updateCart(orderId, payload)
  const completed = await api.checkoutCart(orderId)
  await AsyncStorage.removeItem(ORDER_ID_KEY)
  return completed
})

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    clearLastOrder(state) {
      state.lastOrder = null
    },
  },
  extraReducers: builder => {
    builder
      .addCase(hydrateCart.fulfilled, (state, action) => {
        state.orderId = action.payload.orderId
        state.cart = action.payload.cart
        state.shippingMethods = action.payload.shippingMethods
        state.paymentMethods = action.payload.paymentMethods
      })
      .addCase(addToBag.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(addToBag.fulfilled, (state, action) => {
        state.loading = false
        state.cart = action.payload
        state.orderId = action.payload?.id || state.orderId
      })
      .addCase(addToBag.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || "Could not add item to bag"
      })
      .addCase(setItemQuantity.fulfilled, (state, action) => {
        state.cart = action.payload
      })
      .addCase(removeFromBag.fulfilled, (state, action) => {
        state.cart = action.payload
      })
      .addCase(submitCheckout.pending, state => {
        state.checkingOut = true
        state.error = null
      })
      .addCase(submitCheckout.fulfilled, (state, action) => {
        state.checkingOut = false
        state.lastOrder = action.payload
        state.cart = null
        state.orderId = null
      })
      .addCase(submitCheckout.rejected, (state, action) => {
        state.checkingOut = false
        state.error = action.error.message || "Checkout failed"
      })
  },
})

export const { clearLastOrder } = cartSlice.actions
export default cartSlice.reducer
