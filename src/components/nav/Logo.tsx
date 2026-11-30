import { Pressable, Text } from 'react-native';

import { Brand, Fonts } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';

type Props = {
  size?: number;
  dark?: boolean;
  onPress?: () => void;
};

export function Logo({ size = 30, dark, onPress }: Props) {
  const c = useThemeColors();
  const content = (
    <Text
      style={{
        fontFamily: Fonts.extraBold,
        letterSpacing: -1.8,
        fontSize: size,
        color: dark ? Brand.white : c.text,
      }}
    >
      say
      <Text style={{ color: dark ? Brand.blue2 : Brand.blue }}>.</Text>
    </Text>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityLabel="say. Studio">
        {content}
      </Pressable>
    );
  }
  return content;
}
