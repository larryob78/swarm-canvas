export const designSystem = {
  colors: {
    background: '#0B0F19',
    text: '#FFFFFF',
    muted: '#A7B0C0',
    accent: '#6EE7FF',
    danger: '#FF4D4D',
    surface: '#151B2E',
    border: '#1E2A40',
  },
  typography: {
    H1: { fontSize: 72, lineHeight: 80, fontFamily: 'Inter' },
    H2: { fontSize: 48, lineHeight: 56, fontFamily: 'Inter' },
    Body: { fontSize: 18, lineHeight: 28, fontFamily: 'Inter' },
    Caption: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter' },
  },
  spacing: [4, 8, 12, 16, 24, 32, 48, 64],
  grid: {
    desktop: { columns: 12, margin: 80 },
    mobile: { columns: 4, margin: 24 },
  },
  minFontSize: 12,
}

export type DesignSystem = typeof designSystem
