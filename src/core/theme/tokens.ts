/**
 * Design tokens — single source of truth for colors, spacing, typography.
 * Market colors follow the VN exchange convention:
 * ceiling=purple, floor=cyan, up=green, down=red, reference=yellow.
 */

export const marketColors = {
  ceiling: '#e040fb',
  floor: '#26c6da',
  up: '#00c853',
  down: '#ff1744',
  reference: '#ffab00',
  unchanged: '#9e9e9e',
} as const;

export type MarketColorKey = keyof typeof marketColors;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  accent: string;
  danger: string;
  success: string;
}

export const lightColors: ThemeColors = {
  background: '#ffffff',
  surface: '#f5f7fa',
  surfaceAlt: '#eceff4',
  textPrimary: '#0b1220',
  textSecondary: '#5b6472',
  border: '#d9dee7',
  accent: '#2962ff',
  danger: '#d32f2f',
  success: '#2e7d32',
};

export const darkColors: ThemeColors = {
  background: '#0b1220',
  surface: '#141b2b',
  surfaceAlt: '#1c2436',
  textPrimary: '#eef2f8',
  textSecondary: '#93a0b4',
  border: '#273349',
  accent: '#82aaff',
  danger: '#ef5350',
  success: '#66bb6a',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const typography = {
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 18,
    xl: 24,
  },
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;
