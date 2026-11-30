import { Slot } from 'expo-router';
import { View } from 'react-native';

import { TopPillNav } from '@/components/nav/TopPillNav';
import { useThemeColors } from '@/hooks/use-theme';

export default function TabsLayout() {
  const c = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      <TopPillNav />
      <Slot />
    </View>
  );
}
