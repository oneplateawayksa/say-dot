import { View, type ViewProps, type ViewStyle } from 'react-native';

import { useThemeColors } from '@/hooks/use-theme';

export function Card({
  style,
  children,
  ...rest
}: ViewProps & { style?: ViewStyle }) {
  const c = useThemeColors();
  return (
    <View
      style={[
        {
          backgroundColor: c.card,
          borderWidth: 1,
          borderColor: c.line,
          borderRadius: 20,
          padding: 16,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}
