import {
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';

type Props = {
  children: React.ReactNode;
  dark?: boolean;
  pale?: boolean;
  scroll?: boolean;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  padded?: boolean;
  /** When false, skip top safe-area (e.g. custom header already inset). */
  safeTop?: boolean;
  /**
   * When false, skip home-indicator inset (use inside bottom tabs —
   * the tab bar already owns that space).
   */
  safeBottom?: boolean;
  /** Extra bottom padding beyond the safe inset (e.g. clear a floating FAB). */
  bottomExtra?: number;
};

export function Screen({
  children,
  dark,
  pale,
  scroll = true,
  style,
  contentStyle,
  padded = true,
  safeTop = true,
  safeBottom = true,
  bottomExtra = 0,
}: Props) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  // Intentional navy screens stay brand navy regardless of appearance.
  const bg = dark ? Brand.navy : pale ? c.pale : c.ground;
  const pad = {
    paddingTop: (padded ? 20 : 8) + (safeTop ? insets.top : 0),
    paddingBottom: 24 + (safeBottom ? insets.bottom : 0) + bottomExtra,
    paddingHorizontal: padded ? 22 : 0,
  };

  if (!scroll) {
    return (
      <View style={[styles.fill, { backgroundColor: bg }, pad, style]}>
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.fill, { backgroundColor: bg }, style]}
      contentContainerStyle={[styles.content, pad, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: 16, flexGrow: 1 },
});
