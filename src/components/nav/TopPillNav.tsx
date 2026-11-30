import { router, usePathname } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/nav/Logo';
import { Fonts, FontSize } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';

const TABS = [
  { href: '/(tabs)/studio', label: 'Studio', match: 'studio' },
  { href: '/(tabs)/prompts', label: 'Prompts', match: 'prompts' },
  { href: '/(tabs)/progress', label: 'Progress', match: 'progress' },
  { href: '/(tabs)/profile', label: 'Profile', match: 'profile' },
] as const;

export function TopPillNav({ active }: { active?: string }) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const c = useThemeColors();
  const current =
    active ||
    TABS.find((t) => pathname.includes(t.match))?.match ||
    'studio';

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingHorizontal: 18,
        paddingBottom: 12,
        paddingTop: insets.top + 14,
        backgroundColor: c.card,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
      }}
    >
      <Logo size={FontSize.display} onPress={() => router.replace('/(tabs)/studio')} />
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {TABS.map((t) => {
          const on = current === t.match;
          return (
            <Pressable
              key={t.match}
              onPress={() => router.replace(t.href)}
              style={{
                borderRadius: 99,
                paddingVertical: 7,
                paddingHorizontal: 9,
                backgroundColor: on ? c.pale : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.bold,
                  fontSize: FontSize.md,
                  color: on ? c.iconBlue : c.text,
                }}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
