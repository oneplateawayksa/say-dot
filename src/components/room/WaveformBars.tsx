import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

const BARS = 40;
const IDLE = Array(BARS).fill(6) as number[];

export function WaveformBars({ live }: { live: boolean }) {
  const [hist, setHist] = useState(IDLE);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      setHist((prev) => [...prev.slice(1), 6 + Math.random() * 50]);
    }, 80);
    return () => clearInterval(id);
  }, [live]);

  const bars = live ? hist : IDLE;

  return (
    <View style={styles.row}>
      {bars.map((h, i) => (
        <View
          key={i}
          style={[
            styles.bar,
            {
              height: Math.max(6, h),
              backgroundColor: live ? Colors.coral : '#2A3A63',
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bar: {
    width: 4,
    borderRadius: 4,
  },
});
