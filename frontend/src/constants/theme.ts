/**
 * Theme tokens for Khatabook light and dark modes.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#111827',
    background: '#F4F6F9',
    surface: '#FFFFFF',
    backgroundElement: '#EEF2F6',
    backgroundSelected: '#E2E8F0',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    primary: '#0F52BA',
    primaryLight: '#EFF6FF',
    primaryText: '#FFFFFF',
    give: '#DC2626',
    giveLight: '#FEF2F2',
    get: '#16A34A',
    getLight: '#F0FDF4',
    warning: '#D97706',
    warningLight: '#FFFBEB',
  },
  dark: {
    text: '#F9FAFB',
    background: '#0B0F17',
    surface: '#151B26',
    backgroundElement: '#1E2533',
    backgroundSelected: '#2B3548',
    textSecondary: '#9CA3AF',
    border: '#273043',
    primary: '#3B82F6',
    primaryLight: '#172554',
    primaryText: '#FFFFFF',
    give: '#F87171',
    giveLight: '#3B181C',
    get: '#4ADE80',
    getLight: '#122E1E',
    warning: '#FBBF24',
    warningLight: '#2E220B',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
