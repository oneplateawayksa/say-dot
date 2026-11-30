import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import type { RoomStep } from '@/constants/room';
import { Colors, Fonts } from '@/constants/theme';

export function RoomLetter({
  step,
  size = 30,
  style,
}: {
  step: RoomStep;
  size?: number;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        styles.sl,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: step.c,
          borderWidth: step.c === Colors.navy ? 1.5 : 0,
          borderColor: '#fff',
        },
        style,
      ]}
    >
      <Text style={[styles.l, { color: step.fg, fontSize: size * 0.5 }]}>
        {step.l}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sl: { alignItems: 'center', justifyContent: 'center' },
  l: { fontFamily: Fonts.extraBold },
});
