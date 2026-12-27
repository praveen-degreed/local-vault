import { Platform } from 'react-native';

/** Brand gradient used on headers and the full-colour screens. */
export const Brand = {
  gradientStart: '#0B5C8A',
  gradientEnd: '#0A7C96',
  primary: '#38CDE8',
  onPrimary: '#03222B',
  onBrand: '#FFFFFF',
  onBrandSoft: '#D5F0F7',
} as const;

export const Colors = {
  light: {
    background: '#F2F9FB',
    text: '#10212A',
    textSecondary: '#4A5C64',
    card: '#FFFFFF',
    border: 'rgba(15,45,55,0.12)',
    accentText: '#0A5F7A',
    tabBar: '#FFFFFF',
    danger: '#A3261A',
    success: '#1F7A36',
  },
  dark: {
    background: '#071218',
    text: '#EAF3F6',
    textSecondary: '#A9BEC6',
    card: 'rgba(255,255,255,0.07)',
    border: 'rgba(255,255,255,0.10)',
    accentText: '#86DDF2',
    tabBar: '#0F1E25',
    danger: '#FFB4A8',
    success: '#9BE0A6',
  },
} as const;

export type Theme = { [K in keyof typeof Colors.light]: string };

export const Mono = Platform.select({ ios: 'ui-monospace', default: 'monospace' });

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const Radius = { card: 16, button: 16, field: 14 } as const;
