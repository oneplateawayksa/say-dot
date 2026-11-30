import { useColorScheme } from 'react-native';

import {
  DarkColors,
  LightColors,
  type ThemeColors,
} from '@/constants/theme';
import { useAppStore } from '@/store/app-store';
import type { AppSettings } from '@/types';

export type AppScheme = 'light' | 'dark';

export function resolveScheme(
  appearance: AppSettings['appearance'],
  system: string | null | undefined
): AppScheme {
  if (appearance === 'Light') return 'light';
  if (appearance === 'Dark') return 'dark';
  return system === 'dark' ? 'dark' : 'light';
}

export function colorsForScheme(scheme: AppScheme): ThemeColors {
  return scheme === 'dark' ? DarkColors : LightColors;
}

/** Active theme colors from saved appearance + system scheme. */
export function useThemeColors(): ThemeColors {
  // Subscribe to the stored value (not getSetting) so toggles re-render.
  const appearance =
    (useAppStore((s) => s.settings.appearance) as AppSettings['appearance'] | undefined) ??
    'Light';
  const system = useColorScheme();
  return colorsForScheme(resolveScheme(appearance, system));
}

export function useIsDark(): boolean {
  const appearance =
    (useAppStore((s) => s.settings.appearance) as AppSettings['appearance'] | undefined) ??
    'Light';
  const system = useColorScheme();
  return resolveScheme(appearance, system) === 'dark';
}
