const getAjaxBaseUrl = () => {
  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:3001/ajax`
  }
  return "http://localhost:3001/ajax"
}

const TOKEN_KEY = "aura_admin_token"
const USER_KEY = "aura_admin_user"

export const getAdminToken = (): string | null => {
  if (typeof window === "undefined") return null
  return localStorage.getItem(TOKEN_KEY)
}

export const getAdminUser = (): {
  id?: string
  name?: string
  email?: string
  role?: string
} | null => {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const saveAdminSession = (token: string, admin: any) => {
  if (typeof window === "undefined") return
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(admin || {}))
}

export const clearAdminSession = () => {
  if (typeof window === "undefined") return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const adminFetch = async (path: string, options: RequestInit = {}) => {
  const token = getAdminToken()
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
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
    data = { message: text }
  }

  if (res.status === 401) {
    clearAdminSession()
  }

  return { ok: res.ok, status: res.status, data }
}
