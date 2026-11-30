import { Appearance } from 'react-native';

import type { AppSettings } from '@/types';

export function applyAppearance(mode: AppSettings['appearance']) {
  if (mode === 'Light') Appearance.setColorScheme('light');
  else if (mode === 'Dark') Appearance.setColorScheme('dark');
  else Appearance.setColorScheme('auto');
}
