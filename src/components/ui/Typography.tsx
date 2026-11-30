import { Text, type TextProps, type TextStyle } from 'react-native';

import { Brand, Fonts, FontSize } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';

export function K({
  children,
  dark,
  style,
  mono,
}: {
  children: React.ReactNode;
  dark?: boolean;
  mono?: boolean;
  style?: TextStyle;
}) {
  const c = useThemeColors();
  return (
    <Text
      style={[
        {
          fontSize: FontSize.xs,
          letterSpacing: 2,
          fontFamily: Fonts.bold,
          color: dark ? Brand.darkMuted : c.muted,
          textTransform: 'uppercase',
        },
        mono && {
          fontFamily: Fonts.semiBold,
          letterSpacing: 1.8,
          fontSize: FontSize.sm,
          textTransform: 'uppercase',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function H1({
  children,
  dark,
  style,
  size = FontSize.display,
}: {
  children: React.ReactNode;
  dark?: boolean;
  style?: TextStyle;
  size?: number;
}) {
  const c = useThemeColors();
  return (
    <Text
      style={[
        {
          fontFamily: Fonts.extraBold,
          letterSpacing: -1.1,
          fontSize: size,
          lineHeight: Math.round(size * 1.12),
          color: dark ? Brand.white : c.text,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function P({
  children,
  dark,
  style,
}: TextProps & { dark?: boolean }) {
  const c = useThemeColors();
  return (
    <Text
      style={[
        {
          fontSize: FontSize.body,
          lineHeight: 22,
          color: dark ? Brand.darkText : c.muted,
          fontFamily: Fonts.regular,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Sm({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: TextStyle;
}) {
  const c = useThemeColors();
  return (
    <Text
      style={[
        {
          fontSize: FontSize.md,
          color: c.muted,
          fontFamily: Fonts.regular,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
