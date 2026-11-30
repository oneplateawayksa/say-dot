import { Pressable, Text, type ViewStyle } from 'react-native';

import { Brand, Fonts, FontSize } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';

type Props = {
  label: string;
  on?: boolean;
  blue?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  bg?: string;
  color?: string;
};

export function Chip({ label, on, blue, onPress, style, bg, color }: Props) {
  const c = useThemeColors();
  const activeBg = on ? Brand.navy : blue ? Brand.blue : undefined;
  const activeBorder = on ? Brand.navy : blue ? Brand.blue : c.line;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 99,
          borderWidth: 1,
          borderColor: activeBorder,
          backgroundColor: activeBg ?? c.card,
        },
        bg ? { backgroundColor: bg, borderColor: 'transparent' } : null,
        style,
      ]}
    >
      <Text
        style={{
          fontSize: FontSize.md,
          fontFamily: Fonts.semiBold,
          color: color ?? (on || blue ? Brand.white : c.text),
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
