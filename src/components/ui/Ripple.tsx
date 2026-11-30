import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Colors } from '@/constants/theme';

/** Dot-and-ripple motif from the prototype logo, for dark screens. */
export function Ripple({
  size = 280,
  style,
  opacity = 1,
}: {
  size?: number;
  style?: ViewStyle;
  opacity?: number;
}) {
  return (
    <View style={[styles.wrap, { width: size, height: size, opacity }, style]} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Circle
          cx={100}
          cy={100}
          r={96}
          fill="none"
          stroke={Colors.blue}
          strokeOpacity={0.2}
          strokeWidth={1.2}
        />
        <Circle
          cx={100}
          cy={100}
          r={72}
          fill="none"
          stroke={Colors.blue}
          strokeOpacity={0.3}
          strokeWidth={1.2}
        />
        <Circle
          cx={100}
          cy={100}
          r={48}
          fill="none"
          stroke={Colors.sky}
          strokeOpacity={0.45}
          strokeWidth={1.2}
        />
        <Circle cx={100} cy={100} r={28} fill={Colors.blue} fillOpacity={0.25} />
        <Circle cx={100} cy={100} r={16} fill={Colors.blue} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute' },
});
