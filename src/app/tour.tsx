import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { RoomLetter } from '@/components/room/RoomLetter';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { H1, K, P } from '@/components/ui/Typography';
import { STEPS } from '@/constants/room';
import { Colors, Fonts } from '@/constants/theme';

export default function TourScreen() {
  return (
    <Screen dark contentStyle={{ gap: 16 }}>
      <K dark>Quick tour</K>
      <H1 dark>Give every answer some R.O.O.M.</H1>
      <View style={{ gap: 9 }}>
        {STEPS.map((s) => (
          <View key={s.key} style={styles.row}>
            <RoomLetter step={s} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{s.name}</Text>
              <Text style={styles.line}>{s.line}</Text>
            </View>
          </View>
        ))}
      </View>
      <P dark>
        Pick a prompt, plan it with R.O.O.M. if you like, record, read your
        feedback, then try take 2 and hear the difference.
      </P>
      <View style={{ flex: 1 }} />
      <Button title="Done" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'flex-start',
  },
  name: { color: '#fff', fontFamily: Fonts.bold, fontSize: 16 },
  line: {
    color: Colors.darkText,
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 2,
  },
});
