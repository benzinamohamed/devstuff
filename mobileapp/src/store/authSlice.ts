import AsyncStorage from "@react-native-async-storage/async-storage"
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit"
import { api, CartOrder, CustomerProfile } from "../services/api"
import type { RootState } from "./index"

const AUTH_TOKEN_KEY = "aura_mobile_auth_token"

interface AuthState {
  token: string | null
  authenticated: boolean
  customer: CustomerProfile | null
  orders: CartOrder[]
  loading: boolean
  saving: boolean
  error: string | null
  registerSuccess: boolean
  saveMessage: string | null
}

const initialState: AuthState = {
  token: null,
  authenticated: false,
  customer: null,
  orders: [],
  loading: false,
  saving: false,
  error: null,
  registerSuccess: false,
  saveMessage: null,
}

export const hydrateAuth = createAsyncThunk("auth/hydrate", async () => {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
  if (!token) return null
  try {
    const res = await api.fetchAccount(token)
    if (res && res.customer_settings) {
      if (res.token) await AsyncStorage.setItem(AUTH_TOKEN_KEY, res.token)
      return {
        token: res.token || token,
        customer: res.customer_settings,
        orders: (res.order_statuses?.data || []).filter(o => o.draft !== true),
      }
    }
  } catch {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY)
  }
  return null
})

export const loginCustomer = createAsyncThunk(
  "auth/login",
  async ({ email, password }: { email: string; password: string }) => {
    const res = await api.login(email.trim(), password)
    if (!res.authenticated || !res.token || !res.customer_settings) {
      throw new Error(
        "We could not match that email and password. Check your credentials and try again."
      )
    }
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, res.token)
    return {
      token: res.token,
      customer: res.customer_settings,
      orders: (res.order_statuses?.data || []).filter(o => o.draft !== true),
    }
  }
)

export const registerCustomer = createAsyncThunk(
  "auth/register",
  async (draft: {
    first_name: string
    last_name: string
    email: string
    mobile?: string
    password: string
  }) => {
    const res = await api.register(draft)
    if (!res.isCustomerSaved) {
      throw new Error(
        "An account with this email already exists. Try signing in instead."
      )
    }
    return true
  }
)

export const updateCustomerProfile = createAsyncThunk<
  { token: string; customer: CustomerProfile; orders: CartOrder[] },
  Record<string, any>,
  { state: RootState }
>("auth/updateProfile", async (payload, { getState }) => {
  const token = getState().auth.token
  if (!token) throw new Error("You are not signed in")
  const res = await api.updateAccount({ ...payload, token })
  if (!res.saved || !res.customer_settings) {
    throw new Error("Could not save changes. Please try again.")
  }
  if (res.token) {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, res.token)
  }
  return {
    token: res.token || token,
    customer: res.customer_settings,
    orders: (res.order_statuses?.data || []).filter(o => o.draft !== true),
  }
})

export const refreshCustomerAccount = createAsyncThunk<
  { token: string; customer: CustomerProfile; orders: CartOrder[] } | null,
  void,
  { state: RootState }
>("auth/refresh", async (_, { getState }) => {
  const token = getState().auth.token
  if (!token) return null
  const res = await api.fetchAccount(token)
  if (!res?.customer_settings) return null
  return {
    token: res.token || token,
    customer: res.customer_settings,
    orders: (res.order_statuses?.data || []).filter(o => o.draft !== true),
  }
})

export const logoutCustomer = createAsyncThunk("auth/logout", async () => {
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY)
})

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthMessages(state) {
      state.error = null
      state.saveMessage = null
      state.registerSuccess = false
    },
  },
  extraReducers: builder => {
    builder
      .addCase(hydrateAuth.fulfilled, (state, action) => {
        if (action.payload) {
          state.token = action.payload.token
          state.authenticated = true
          state.customer = action.payload.customer
          state.orders = action.payload.orders
        }
      })
      .addCase(loginCustomer.pending, state => {
        state.loading = true
        state.error = null
        state.registerSuccess = false
      })
      .addCase(loginCustomer.fulfilled, (state, action) => {
        state.loading = false
        state.authenticated = true
        state.token = action.payload.token
        state.customer = action.payload.customer
        state.orders = action.payload.orders
      })
      .addCase(loginCustomer.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || "Sign in failed"
      })
      .addCase(registerCustomer.pending, state => {
        state.loading = true
        state.error = null
        state.registerSuccess = false
      })
      .addCase(registerCustomer.fulfilled, state => {
        state.loading = false
        state.registerSuccess = true
      })
      .addCase(registerCustomer.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || "Registration failed"
      })
      .addCase(updateCustomerProfile.pending, state => {
        state.saving = true
        state.error = null
        state.saveMessage = null
      })
      .addCase(updateCustomerProfile.fulfilled, (state, action) => {
        state.saving = false
        state.token = action.payload.token
        state.customer = action.payload.customer
        state.orders = action.payload.orders
        state.saveMessage = "Your personal information has been saved."
      })
      .addCase(updateCustomerProfile.rejected, (state, action) => {
        state.saving = false
        state.error = action.error.message || "Could not update profile"
      })
      .addCase(refreshCustomerAccount.fulfilled, (state, action) => {
        if (action.payload) {
          state.token = action.payload.token
          state.customer = action.payload.customer
          state.orders = action.payload.orders
        }
      })
      .addCase(logoutCustomer.fulfilled, state => {
        state.token = null
        state.authenticated = false
        state.customer = null
        state.orders = []
        state.error = null
        state.saveMessage = null
      })
  },
})

export const { clearAuthMessages } = authSlice.actions
export default authSlice.reducer
