import { THEMES, type Theme } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { usePreferences } from '@/vault/preferences';

export function useTheme(): Theme {
  const { theme } = usePreferences().preferences;
  return THEMES[theme][useIsDark() ? 'dark' : 'light'];
}

export function useIsDark(): boolean {
  return useColorScheme() === 'dark';
}
