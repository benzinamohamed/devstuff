import { Platform } from "react-native"

const getHost = () => {
  const envHost = process.env.EXPO_PUBLIC_API_HOST
  if (envHost && envHost.trim().length > 0) return envHost.trim()
  if (Platform.OS === "android") return "10.0.2.2"
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return window.location.hostname || "localhost"
  }
  return "localhost"
}

export const getAjaxBaseUrl = () => `http://${getHost()}:3001/ajax`
export const getStoreBaseUrl = () => `http://${getHost()}:3000`

export const resolveImageUrl = (rawUrl?: string | null, width?: number) => {
  if (!rawUrl) return ""
  const host = getHost()
  let url = rawUrl.replace("http://localhost:3000", `http://${host}:3000`)
  if (width && url.includes("/images/products/")) {
    const idx = url.lastIndexOf("/")
    url = `${url.substring(0, idx)}/${width}/${url.substring(idx + 1)}`
  }
  return url
}

export const resolveAssetUrl = (filename: string) =>
  `${getStoreBaseUrl()}/assets/images/${filename}`

export const stripHtmlToParagraphs = (html?: string | null): string[] => {
  if (!html) return []
  return html
    .replace(/<\/p>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .split("\n")
    .map(p => p.trim())
    .filter(Boolean)
}

async function request<T = any>(
  path: string,
  options: RequestInit = {},
  orderId?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  }
  if (orderId) {
    headers["X-Order-Id"] = orderId
  }

  const res = await fetch(`${getAjaxBaseUrl()}${path}`, {
    ...options,
    headers,
  })
  const text = await res.text()
  let data: any = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!res.ok) {
    const message =
      (data && (data.error || data.message)) || `Request failed (${res.status})`
    throw new Error(message)
  }
  return data as T
}

export interface ProductImage {
  id: string
  url: string
  alt?: string
  filename?: string
  position?: number
}

export interface ProductAttribute {
  name: string
  value: string
}

export interface Product {
  id: string
  name: string
  slug: string
  sku: string
  category_id: string
  category_name?: string
  description?: string
  regular_price: number
  sale_price?: number
  price: number
  on_sale?: boolean
  stock_quantity: number
  stock_status: string
  enabled: boolean
  images?: ProductImage[]
  attributes?: ProductAttribute[]
  related_product_ids?: string[]
  tags?: string[]
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  image?: string
  enabled: boolean
}

export interface CartItem {
  id: string
  product_id: string
  name: string
  sku?: string
  quantity: number
  price: number
  price_total: number
  image_url?: string
  product_image?: ProductImage[]
}

export interface CartOrder {
  id: string
  number?: number
  draft?: boolean
  email?: string
  first_name?: string
  last_name?: string
  mobile?: string
  items: CartItem[]
  subtotal: number
  shipping_total: number
  discount_total?: number
  grand_total: number
  shipping_method_id?: string
  payment_method_id?: string
  shipping_address?: Address
  billing_address?: Address
  date_placed?: string
  date_created?: string
}

export interface Address {
  full_name?: string
  address1?: string
  address2?: string
  city?: string
  state?: string
  postal_code?: string
  country?: string
  phone?: string
}

export interface ShippingMethod {
  id: string
  name: string
  description?: string
  price: number
  enabled: boolean
  fields?: Array<{ key: string; label: string; required: boolean }>
}

export interface PaymentMethod {
  id: string
  name: string
  description?: string
  enabled: boolean
}

export interface CustomerProfile {
  id: string
  full_name: string
  first_name: string
  last_name: string
  email: string
  mobile?: string
  gender?: string
  birthdate?: string | null
  note?: string
  addresses?: Address[]
  date_created?: string
}

export const api = {
  fetchProducts: (params?: {
    limit?: number
    category_id?: string
    search?: string
    sort?: string
    ids?: string[]
  }) => {
    const q = new URLSearchParams()
    q.set("limit", String(params?.limit || 50))
    if (params?.category_id) q.set("category_id", params.category_id)
    if (params?.search) q.set("search", params.search)
    if (params?.sort) q.set("sort", params.sort)
    if (params?.ids && params.ids.length > 0) q.set("ids", params.ids.join(","))
    return request<{ total_count: number; data: Product[] }>(
      `/products?${q.toString()}`
    )
  },

  fetchProductById: (id: string) => request<Product>(`/products/${id}`),

  fetchCategories: () => request<Category[]>("/categories"),

  fetchCart: (orderId: string) =>
    request<CartOrder | null>("/cart", { method: "GET" }, orderId),

  addCartItem: (
    orderId: string | null,
    item: { product_id: string; quantity: number }
  ) =>
    request<CartOrder>(
      "/cart/items",
      { method: "POST", body: JSON.stringify(item) },
      orderId
    ),

  updateCartItem: (orderId: string, itemId: string, quantity: number) =>
    request<CartOrder>(
      `/cart/items/${itemId}`,
      { method: "PUT", body: JSON.stringify({ quantity }) },
      orderId
    ),

  deleteCartItem: (orderId: string, itemId: string) =>
    request<CartOrder>(
      `/cart/items/${itemId}`,
      { method: "DELETE" },
      orderId
    ),

  updateCart: (orderId: string, payload: Record<string, any>) =>
    request<CartOrder>(
      "/cart",
      { method: "PUT", body: JSON.stringify(payload) },
      orderId
    ),

  checkoutCart: (orderId: string) =>
    request<CartOrder>(
      "/cart/checkout",
      { method: "PUT", body: JSON.stringify({}) },
      orderId
    ),

  fetchShippingMethods: (orderId?: string | null) =>
    request<ShippingMethod[]>("/shipping_methods", { method: "GET" }, orderId),

  fetchPaymentMethods: (orderId?: string | null) =>
    request<PaymentMethod[]>("/payment_methods", { method: "GET" }, orderId),

  login: (email: string, password: string) =>
    request<{
      token: string
      authenticated: boolean
      loggedin_failed: boolean
      customer_settings: CustomerProfile | null
      order_statuses: { total_count: number; data: CartOrder[] } | null
    }>("/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (draft: {
    first_name: string
    last_name: string
    email: string
    mobile?: string
    password: string
  }) =>
    request<{
      status: boolean
      isRightToken: boolean
      isCustomerSaved: boolean
    }>("/register", {
      method: "POST",
      body: JSON.stringify(draft),
    }),

  fetchAccount: (token: string) =>
    request<{
      token: string
      authenticated: boolean
      customer_settings: CustomerProfile | null
      order_statuses: { total_count: number; data: CartOrder[] } | null
    }>("/customer-account", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),

  updateAccount: (payload: Record<string, any>) =>
    request<{
      token: string
      authenticated: boolean
      saved: boolean
      customer_settings: CustomerProfile
      order_statuses: { total_count: number; data: CartOrder[] }
    }>("/customer-account", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
}
