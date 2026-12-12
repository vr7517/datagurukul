/**
 * Canonical Light-first Spatial Minimalism design tokens for DataGurukul.
 */
export const colors = {
  background: "#F7F7F4",
  surface: "#FFFFFF",
  textPrimary: "#202124",
  textSecondary: "#777A7D",
  border: "#E8E8E4",
  accentMuted: "#647D91",
} as const;

export const spacing = {
  xs: "0.25rem",
  sm: "0.5rem",
  md: "1rem",
  lg: "1.5rem",
  xl: "2rem",
  "2xl": "3rem",
} as const;

export const radii = {
  sm: "6px",
  md: "10px",
  lg: "14px",
  xl: "20px",
} as const;

export const shadows = {
  subtle: "0 1px 2px rgba(32, 33, 36, 0.04)",
  elevated: "0 8px 24px rgba(32, 33, 36, 0.06)",
} as const;

export type DesignTokens = {
  colors: typeof colors;
  spacing: typeof spacing;
  radii: typeof radii;
  shadows: typeof shadows;
};
