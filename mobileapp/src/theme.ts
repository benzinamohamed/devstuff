export const colors = {
  bg: "#ffffff",
  surfacePhoto: "#f4f4f4",
  ink: "#111111",
  inkBody: "#333333",
  inkMuted: "#666666",
  inkSubtle: "#737373",
  line: "#e5e5e5",
  lineStrong: "#d4d4d4",
  photoBorder: "rgba(17, 17, 17, 0.07)",
  danger: "#b91c1c",
  dangerBg: "#fef2f2",
  dangerBorder: "#fecaca",
  white: "#ffffff",
  footerBg: "#111111",
  glassBg: "rgba(255, 255, 255, 0.78)",
  glassBorder: "rgba(17, 17, 17, 0.09)",
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
}

export const formatMoney = (amount?: number | string | null) => {
  const num = Number(amount || 0)
  return `$${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export const formatDate = (raw?: string | Date | null) => {
  if (!raw) return "Not provided"
  const d = new Date(raw)
  if (isNaN(d.getTime())) return "Not provided"
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}
