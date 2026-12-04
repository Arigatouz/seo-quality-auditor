export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TRANSITION_FRAMES = 15;
export const TOTAL_DURATION_FRAMES = 9000; // Exact 5:00 at 30 fps

export const COLORS = {
  bgCanvas: "#07070d",
  bgSurface: "#10101a",
  bgCard: "#171726",
  bgCardSoft: "#1d1d30",
  border: "#2a2d46",
  borderBright: "#3a4066",
  cyan: "#00f3ff",
  magenta: "#ff00ff",
  mint: "#05ffa1",
  yellow: "#fcee0a",
  crimson: "#ff2a6d",
  orange: "#fb923c",
  violet: "#ba84ff",
  textPrimary: "#f1f5ff",
  textSecondary: "#9aa6c4",
  textMuted: "#6c7794",
  passBg: "rgba(5, 255, 161, 0.12)",
  passBorder: "rgba(5, 255, 161, 0.45)",
  warnBg: "rgba(252, 238, 10, 0.11)",
  warnBorder: "rgba(252, 238, 10, 0.45)",
  failBg: "rgba(255, 42, 109, 0.14)",
  failBorder: "rgba(255, 42, 109, 0.5)",
  infoBg: "rgba(0, 243, 255, 0.11)",
  infoBorder: "rgba(0, 243, 255, 0.45)",
} as const;

export const FONTS = {
  display:
    '"Chakra Petch", "Space Grotesk", "Avenir Next", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  body: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace',
} as const;
