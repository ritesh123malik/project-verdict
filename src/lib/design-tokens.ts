export const colors = {
  ink: "#111111",
  "on-primary": "#ffffff",
  canvas: "#ffffff",
  "soft-cloud": "#f5f5f5",
  hairline: "#cacacb",
  "hairline-soft": "#e5e5e5",
  charcoal: "#39393b",
  ash: "#4b4b4d",
  mute: "#707072",
  stone: "#9e9ea0",
  sale: "#d30005",
  "sale-deep": "#780700",
  success: "#007d48",
  "success-bright": "#1eaa52",
  info: "#1151ff",
  "info-deep": "#0034e3",
  "accent-pink": "#ed1aa0",
  "accent-pink-soft": "#ffb0dd",
  "accent-purple-soft": "#beaffd",
  "accent-purple-pale": "#d6d1ff",
  "accent-teal": "#0a7281",
  "accent-pink-deep": "#4c012d",
} as const;

export const spacing = {
  xxs: "2px",
  xs: "4px",
  sm: "8px",
  md: "12px",
  lg: "18px",
  xl: "24px",
  xxl: "30px",
  section: "48px",
} as const;

export const fonts = {
  "display-campaign": '"Nike Futura ND", "Helvetica Now Text Medium", Helvetica, Arial',
  heading: '"Helvetica Now Display Medium"',
  ui: '"Helvetica Now Text Medium"',
  body: '"Helvetica Now Text"',
  arabic: '"Neue Frutiger Arabic"',
  legal: '"Helvetica Neue"',
} as const;

export const typography = {
  "display-campaign": { fontSize: "96px", lineHeight: "0.9", fontWeight: 500, letterSpacing: "0" },
  "heading-xl": { fontSize: "32px", lineHeight: "1.2", fontWeight: 500, letterSpacing: "0" },
  "heading-lg": { fontSize: "24px", lineHeight: "1.2", fontWeight: 500, letterSpacing: "0" },
  "heading-md": { fontSize: "16px", lineHeight: "1.75", fontWeight: 500, letterSpacing: "0" },
  "body-md": { fontSize: "16px", lineHeight: "1.5", fontWeight: 400, letterSpacing: "0" },
  "body-strong": { fontSize: "16px", lineHeight: "1.5", fontWeight: 500, letterSpacing: "0" },
  "button-lg": { fontSize: "24px", lineHeight: "1.2", fontWeight: 500, letterSpacing: "0" },
  "button-md": { fontSize: "16px", lineHeight: "1.5", fontWeight: 500, letterSpacing: "0" },
  "button-sm": { fontSize: "14px", lineHeight: "1.5", fontWeight: 500, letterSpacing: "0" },
  "link-md": { fontSize: "16px", lineHeight: "1.75", fontWeight: 500, letterSpacing: "0" },
  "caption-md": { fontSize: "14px", lineHeight: "1.5", fontWeight: 500, letterSpacing: "0" },
  "caption-sm": { fontSize: "12px", lineHeight: "1.5", fontWeight: 500, letterSpacing: "0" },
  "utility-xs": { fontSize: "9px", lineHeight: "1.75", fontWeight: 500, letterSpacing: "0" },
} as const;

export const radius = {
  none: "0px",
  sm: "18px",
  md: "24px",
  lg: "30px",
  full: "9999px",
} as const;
