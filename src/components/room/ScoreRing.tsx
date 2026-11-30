import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { band, type RoomStep } from '@/constants/room';
import { Fonts } from '@/constants/theme';

type Props = {
  step: RoomStep;
  value: number;
  size?: number;
  showBand?: boolean;
};

export function ScoreRing({ step, value, size = 60, showBand = true }: Props) {
  const r = size * 0.42;
  const c = 2 * Math.PI * r;
  const L = c;
  const [, label, color] = band(value);
  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={step.tint}
            strokeWidth={7}
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={step.c}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={`${((value / 10) * L).toFixed(1)} ${L}`}
            rotation={-90}
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Text style={styles.val}>{value}</Text>
        </View>
      </View>
      <Text style={styles.name}>{step.name.replace(' the room', '')}</Text>
      {showBand ? (
        <Text style={[styles.band, { color }]}>{label}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  val: { fontFamily: Fonts.extraBold, fontSize: 17 },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 11.5,
    marginTop: 5,
    textAlign: 'center',
  },
  band: { fontFamily: Fonts.bold, fontSize: 10.5 },
});
