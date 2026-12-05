import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { SituationArt } from '@/components/ui/SituationArt';
import { H1, K, P } from '@/components/ui/Typography';
import { CAT_LABEL, GOAL, mainGoal, SPEAKING_CUES } from '@/content/goals';
import { PROMPTS } from '@/content/prompts';
import { Brand, Fonts, FontSize, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { dailyPrompt } from '@/lib/daily';
import { useAppStore } from '@/store/app-store';
import type { CategoryName, GoalName } from '@/types';

const SITUATION_META: Record<
  string,
  { title: string; desc: string; bg: string; art: CategoryName }
> = {
  Feelings: {
    title: 'Saying how I feel',
    desc: 'Say it honestly, without blaming.',
    bg: '#FFE4DC',
    art: 'Feelings',
  },
  Everyday: {
    title: 'Everyday conversation',
    desc: 'Make a point in everyday conversation.',
    bg: '#D8ECFB',
    art: 'Everyday',
  },
  Interviews: {
    title: 'Interview answers',
    desc: 'Answer clearly under pressure.',
    bg: '#E9E3FB',
    art: 'Interviews',
  },
  Pitching: {
    title: 'Pitch an idea',
    desc: 'Make an idea easy to remember.',
    bg: '#FFE0C7',
    art: 'Pitching',
  },
  Meetings: {
    title: 'Leading meetings',
    desc: 'Give updates people can act on.',
    bg: '#E1E5EE',
    art: 'Meetings',
  },
  Difficult: {
    title: 'Difficult conversations',
    desc: 'Say no and push back with care.',
    bg: '#FFE4DC',
    art: 'Difficult',
  },
  Networking: {
    title: 'Networking',
    desc: 'Introduce yourself in one clear line.',
    bg: '#DDF0FD',
    art: 'Networking',
  },
  Confidence: {
    title: 'Speaking with confidence',
    desc: 'Speak up and sound sure.',
    bg: '#D7F2EC',
    art: 'Confidence',
  },
};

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

type SituationCard = {
  cat: CategoryName;
  tag: 'Main focus' | 'Also practise' | null;
};

function situationCards(goals: GoalName[]): SituationCard[] {
  const cards: SituationCard[] = [];
  const seen = new Set<CategoryName>();

  const mainCat = GOAL[goals[0]]?.cat;
  if (mainCat) {
    cards.push({ cat: mainCat, tag: 'Main focus' });
    seen.add(mainCat);
  }

  let alsoCount = 0;
  for (const g of goals.slice(1)) {
    if (alsoCount >= 3) break;
    const cat = GOAL[g]?.cat;
    if (!cat || seen.has(cat)) continue;
    cards.push({ cat, tag: 'Also practise' });
    seen.add(cat);
    alsoCount += 1;
  }

  if (!cards.length) {
    for (const cat of ['Interviews', 'Pitching', 'Everyday'] as CategoryName[]) {
      cards.push({ cat, tag: null });
    }
  }

  return cards;
}

export default function StudioScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const goals = useAppStore((s) => s.goals);
  const takes = useAppStore((s) => s.takes);
  const shuffle = useAppStore((s) => s.shuffle);
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const len = useAppStore((s) => s.len);

  const p = dailyPrompt(goals, takes, shuffle, ownPrompts);
  const dayNum = (takes[0]?.date || '2026-01-01').slice(-2);
  const dayParity = Number(dayNum) || 1;
  const cue =
    dayParity % 2
      ? SPEAKING_CUES[dayParity % SPEAKING_CUES.length]
      : mainGoal(goals).cue;
  const catLabel = CAT_LABEL[p.cat] || p.cat;
  const cards = useMemo(() => situationCards(goals), [goals]);
  const practisedByCat = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    for (const t of takes) {
      const prompt = PROMPTS.find((x) => x.id === t.pid);
      if (!prompt) continue;
      if (!map[prompt.cat]) map[prompt.cat] = new Set();
      map[prompt.cat].add(prompt.id);
    }
    return map;
  }, [takes]);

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
            onPress={() => router.push('/focus' as never)}
            style={({ pressed }) => [
              styles.newPrompt,
              pressed && { opacity: 0.88 },
            ]}
          >
            <Text style={styles.newPromptText}>Change focus</Text>
          </Pressable>
        </View>
      </LinearGradient>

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

      <Card style={styles.cueCard}>
        <Text style={styles.cueTitle}>Your speaking cue</Text>
        <P style={{ marginTop: 8, fontSize: 15.5 }}>{cue}</P>
        <Pressable
          onPress={() => router.push('/plan')}
          style={({ pressed }) => [
            styles.reviewPlan,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={styles.reviewPlanText}>Review my practice plan</Text>
        </Pressable>
      </Card>

      <View style={styles.situHeader}>
        <Text style={styles.situHeading}>Practice by situation</Text>
      </View>

      <View style={styles.situList}>
        {cards.map(({ cat, tag }) => {
          const meta = SITUATION_META[cat] || SITUATION_META.Everyday;
          const total = Math.min(
            PROMPTS.filter((x) => x.cat === cat).length || 8,
            8
          );
          const done = practisedByCat[cat]?.size || 0;
          const isNew = done === 0;
          const progress = total ? Math.min(done / total, 1) : 0;
          return (
            <Pressable
              key={cat}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/prompts',
                  params: { cat },
                })
              }
              style={({ pressed }) => [
                styles.situRow,
                pressed && { opacity: 0.9 },
              ]}
            >
              <SituationArt kind={meta.art} />
              <View style={styles.situCopy}>
                <View style={styles.situTitleRow}>
                  <Text style={styles.situTitle}>{meta.title}</Text>
                  {isNew ? <Text style={styles.newTag}>New</Text> : null}
                </View>
                {tag ? <Text style={styles.focusTag}>{tag}</Text> : null}
                <Text style={styles.situDesc}>{meta.desc}</Text>
                <View style={styles.progressMeta}>
                  <Text style={styles.progressTag}>
                    {done} of {total} practised
                  </Text>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${progress * 100}%` },
                      ]}
                    />
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { gap: 18, paddingBottom: 8 },
    title: { marginTop: 4 },
    challenge: {
      borderRadius: 24,
      padding: 20,
      overflow: 'hidden',
      minHeight: 210,
      justifyContent: 'flex-end',
      gap: 8,
    },
    challengeQ: {
      fontFamily: Fonts.extraBold,
      fontSize: 24,
      lineHeight: 28,
      color: Brand.white,
      letterSpacing: -0.4,
      maxWidth: 240,
    },
    challengeMeta: {
      fontFamily: Fonts.semiBold,
      fontSize: FontSize.sm,
      color: '#A9C2F0',
    },
    challengeActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 8,
      alignItems: 'center',
    },
    flexBtn: { flex: 1 },
    newPrompt: {
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: 'rgba(255,255,255,0.35)',
    },
    newPromptText: {
      color: Brand.white,
      fontFamily: Fonts.bold,
      fontSize: 14,
    },
    cueCard: { gap: 0 },
    cueTitle: {
      fontFamily: Fonts.extraBold,
      fontSize: 16,
      color: c.text,
    },
    reviewPlan: { marginTop: 12, alignSelf: 'flex-start' },
    reviewPlanText: {
      fontFamily: Fonts.bold,
      fontSize: 14,
      color: Brand.blue,
    },
    situHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 4,
    },
    situHeading: {
      fontFamily: Fonts.extraBold,
      fontSize: 17,
      color: c.text,
    },
    situList: { gap: 10 },
    situRow: {
      flexDirection: 'row',
      gap: 14,
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.line,
      padding: 10,
      paddingRight: 14,
    },
    situCopy: { flex: 1, gap: 4 },
    situTitleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    situTitle: {
      flex: 1,
      fontFamily: Fonts.bold,
      fontSize: 15.5,
      color: c.text,
    },
    focusTag: {
      fontFamily: Fonts.semiBold,
      fontSize: 11,
      color: Brand.blue,
    },
    situDesc: {
      fontFamily: Fonts.regular,
      fontSize: 13.5,
      color: c.muted,
    },
    newTag: {
      fontFamily: Fonts.bold,
      fontSize: 11,
      color: Brand.coral,
    },
    progressMeta: { gap: 5, marginTop: 2 },
    progressTag: {
      fontFamily: Fonts.semiBold,
      fontSize: 11,
      color: c.muted,
    },
    progressTrack: {
      height: 3,
      borderRadius: 2,
      backgroundColor: c.line,
      overflow: 'hidden',
    },
    progressFill: {
      height: 3,
      borderRadius: 2,
      backgroundColor: Brand.blue,
    },
    ownBox: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.line,
      padding: 16,
      gap: 8,
    },
    ownTitle: {
      fontFamily: Fonts.extraBold,
      fontSize: 16,
      color: c.text,
    },
    ownDesc: {
      fontFamily: Fonts.regular,
      fontSize: 14,
      color: c.muted,
      lineHeight: 20,
    },
    ownBtn: { marginTop: 4 },
  });
}
