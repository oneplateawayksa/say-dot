import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { SituationArt } from '@/components/ui/SituationArt';
import { H1, K, P } from '@/components/ui/Typography';
import { CAT_LABEL, mainGoal, SPEAKING_CUES } from '@/content/goals';
import { Brand, Fonts, FontSize, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { dailyPrompt } from '@/lib/daily';
import { useAppStore } from '@/store/app-store';

const SITUATIONS: {
  cat: string;
  title: string;
  desc: string;
  bg: string;
}[] = [
  {
    cat: 'Everyday',
    title: 'Everyday conversation',
    desc: 'Make a point in everyday conversation.',
    bg: '#D8ECFB',
  },
  {
    cat: 'Interviews',
    title: 'Interview answers',
    desc: 'Answer clearly under pressure.',
    bg: '#E9E3FB',
  },
  {
    cat: 'Pitching',
    title: 'Pitch an idea',
    desc: 'Make an idea easy to remember.',
    bg: '#FFE0C7',
  },
];

function RainLines() {
  const lines = Array.from({ length: 22 }, (_, i) => {
    const x = 10 + i * 9;
    const len = 90 + ((i * 37) % 70);
    const y = 40 + ((i * 53) % 60);
    return (
      <Line
        key={i}
        x1={x}
        y1={y}
        x2={x + 38}
        y2={y + len * 1.3}
        stroke="#7F9CE0"
        strokeOpacity={0.25 + ((i * 7) % 5) / 12}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    );
  });
  return (
    <Svg
      width={230}
      height={300}
      viewBox="0 0 230 300"
      style={{ position: 'absolute', right: -20, top: 30 }}
      pointerEvents="none"
    >
      {lines}
    </Svg>
  );
}

export default function StudioScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const goals = useAppStore((s) => s.goals);
  const takes = useAppStore((s) => s.takes);
  const shuffle = useAppStore((s) => s.shuffle);
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const len = useAppStore((s) => s.len);
  const bumpShuffle = useAppStore((s) => s.bumpShuffle);

  const p = dailyPrompt(goals, takes, shuffle, ownPrompts);
  // Alternate cue using day-of-month from ISO date helper (pure relative to store tick)
  const dayNum = (takes[0]?.date || '2026-01-01').slice(-2);
  const dayParity = Number(dayNum) || 1;
  const cue =
    dayParity % 2
      ? SPEAKING_CUES[dayParity % SPEAKING_CUES.length]
      : mainGoal(goals).cue;
  const catLabel = CAT_LABEL[p.cat] || p.cat;

  return (
    <Screen safeBottom={false} bottomExtra={28} contentStyle={styles.content}>
      <View>
        <K mono style={{ color: c.text }}>
          Speaking practice
        </K>
        <H1 size={32} style={styles.title}>
          Your practice studio
        </H1>
        <P style={{ marginTop: 8 }}>
          Choose a prompt, find your point and hear it land on your second take.
        </P>
      </View>

      <LinearGradient
        colors={['#0A1736', '#13285A', '#26478A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.challenge}
      >
        <RainLines />
        <K mono style={{ color: '#A9C2F0' }}>
          Daily challenge · {p.s} seconds
        </K>
        <Text style={styles.challengeQ}>{p.q}</Text>
        <Text style={styles.challengeMeta}>
          {catLabel} · {len}-minute plan
        </Text>
        <View style={styles.challengeActions}>
          <Button
            title="Start challenge"
            onPress={() => router.push(`/prepare?pid=${p.id}`)}
            style={styles.flexBtn}
          />
          <Pressable
            onPress={bumpShuffle}
            style={({ pressed }) => [
              styles.newPrompt,
              pressed && { opacity: 0.88 },
            ]}
          >
            <Text style={styles.newPromptText}>New prompt</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <Card style={styles.cueCard}>
        <Text style={styles.cueTitle}>Your speaking cue</Text>
        <P style={{ marginTop: 8, fontSize: 15.5 }}>{cue}</P>
        <Pressable onPress={() => router.push('/plan')} style={styles.linkBtn}>
          <Text style={styles.linkText}>Review my practice plan</Text>
        </Pressable>
      </Card>

      <View style={styles.situHeader}>
        <Text style={styles.situHeading}>Practice by situation</Text>
        <Pressable onPress={() => router.push('/(tabs)/prompts')}>
          <Text style={styles.linkText}>All prompts</Text>
        </Pressable>
      </View>

      <View style={styles.situList}>
        {SITUATIONS.map((s) => (
          <Pressable
            key={s.cat}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/prompts',
                params: { cat: s.cat },
              })
            }
            style={({ pressed }) => [
              styles.situRow,
              pressed && { opacity: 0.9 },
            ]}
          >
            <SituationArt kind={s.cat as 'Everyday' | 'Interviews' | 'Pitching'} />
            <View style={styles.situCopy}>
              <Text style={styles.situTitle}>{s.title}</Text>
              <Text style={styles.situDesc}>{s.desc}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={styles.ownBox}>
        <Text style={styles.ownTitle}>Bring your own situation</Text>
        <Text style={styles.ownDesc}>
          Rehearse a conversation that&apos;s actually coming up.
        </Text>
        <Button
          title="Practise my situation"
          variant="out"
          onPress={() => router.push('/own')}
          style={styles.ownBtn}
        />
      </View>

      <View style={styles.footer}>
        <Pressable onPress={() => router.push('/plan')}>
          <Text style={styles.footerLink}>My practice plan</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { gap: 18 },
    title: { marginTop: 6, letterSpacing: -1.4 },
    challenge: {
      borderRadius: 24,
      paddingVertical: 22,
      paddingHorizontal: 20,
      overflow: 'hidden',
      position: 'relative',
    },
    challengeQ: {
      fontSize: FontSize.hero,
      fontFamily: Fonts.extraBold,
      letterSpacing: -1.4,
      lineHeight: 36,
      color: Brand.white,
      marginVertical: 12,
      maxWidth: 300,
    },
    challengeMeta: { fontSize: FontSize.body, color: '#DCE6F7' },
    challengeActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 20,
      flexWrap: 'wrap',
    },
    flexBtn: { flex: 1, minWidth: 140, minHeight: 50 },
    newPrompt: {
      minHeight: 50,
      paddingHorizontal: 18,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: '#8EA6D6',
      alignItems: 'center',
      justifyContent: 'center',
    },
    newPromptText: {
      color: Brand.white,
      fontFamily: Fonts.bold,
      fontSize: FontSize.lg,
    },
    cueCard: { borderRadius: 22, padding: 20 },
    cueTitle: {
      fontSize: FontSize.display,
      fontFamily: Fonts.extraBold,
      letterSpacing: -1.2,
      color: c.text,
    },
    linkBtn: { marginTop: 12, alignSelf: 'flex-start' },
    linkText: {
      fontFamily: Fonts.bold,
      fontSize: FontSize.lg,
      color: Brand.blue,
    },
    situHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    situHeading: {
      fontSize: FontSize.xl,
      fontFamily: Fonts.extraBold,
      letterSpacing: -0.6,
      color: c.text,
    },
    situList: { gap: 12 },
    situRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      padding: 14,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
    },
    situArt: {
      width: 72,
      height: 58,
      borderRadius: 12,
    },
    situCopy: { flex: 1 },
    situTitle: {
      fontFamily: Fonts.extraBold,
      fontSize: FontSize.xl,
      letterSpacing: -0.6,
      color: c.text,
    },
    situDesc: {
      fontSize: FontSize.md,
      color: c.muted,
      marginTop: 3,
      lineHeight: 20,
      fontFamily: Fonts.regular,
    },
    ownBox: {
      backgroundColor: c.softBtn,
      borderWidth: 1.5,
      borderColor: c.line,
      borderRadius: 22,
      padding: 20,
    },
    ownTitle: {
      fontSize: FontSize.title,
      fontFamily: Fonts.extraBold,
      letterSpacing: -0.8,
      color: c.text,
    },
    ownDesc: {
      fontSize: FontSize.body,
      lineHeight: 22,
      marginTop: 4,
      color: c.muted,
      fontFamily: Fonts.regular,
    },
    ownBtn: {
      width: 'auto',
      alignSelf: 'flex-start',
      marginTop: 14,
      borderWidth: 0,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: c.line,
      paddingTop: 14,
      marginTop: 4,
    },
    footerLink: {
      fontSize: FontSize.md,
      fontFamily: Fonts.bold,
      color: Brand.blue,
    },
  });
}
