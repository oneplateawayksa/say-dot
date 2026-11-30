import {
  ActivityIndicator,
  Pressable,
  Text,
  type ViewStyle,
} from 'react-native';

import { Brand, Fonts, FontSize } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';

type Variant = 'primary' | 'ghost' | 'out' | 'coral' | 'black' | 'soft';

type Props = {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: Variant;
  /** Ghost label turns white on dark navy screens (matches prototype). */
  dark?: boolean;
  style?: ViewStyle;
  left?: React.ReactNode;
};

export function Button({
  title,
  onPress,
  disabled,
  loading,
  variant = 'primary',
  dark,
  style,
  left,
}: Props) {
  const c = useThemeColors();

  const variantBg: Record<Variant, ViewStyle> = {
    primary: { backgroundColor: Brand.blue },
    ghost: { backgroundColor: 'transparent', width: 'auto' },
    out: {
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderColor: c.line,
    },
    coral: { backgroundColor: Brand.coral },
    black: { backgroundColor: '#000' },
    soft: { backgroundColor: c.softBtn, width: 'auto', minHeight: 44 },
  };

  const textColor =
    variant === 'ghost'
      ? dark
        ? Brand.white
        : Brand.blue
      : variant === 'out' || variant === 'coral' || variant === 'soft'
        ? c.text
        : Brand.white;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 54,
          borderRadius: 16,
          paddingHorizontal: 18,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          width: '100%',
        },
        variantBg[variant] || variantBg.primary,
        (disabled || loading) && { backgroundColor: c.disabledBtn },
        pressed && !disabled && { opacity: 0.88 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? Brand.white : Brand.blue} />
      ) : (
        <>
          {left}
          <Text
            style={{
              color: disabled || loading ? '#5B6B85' : textColor,
              fontFamily: variant === 'coral' ? Fonts.extraBold : Fonts.bold,
              fontSize: FontSize.lg,
            }}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
