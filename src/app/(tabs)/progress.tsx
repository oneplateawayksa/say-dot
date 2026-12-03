import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ColorTranscript } from '@/components/room/ColorTranscript';
import { RoomLetter } from '@/components/room/RoomLetter';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { H1, P, Sm } from '@/components/ui/Typography';
import { STEPS, TIPS, band, overall } from '@/constants/room';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { getPrompt } from '@/content/prompts';
import { fmtTime, streak, streakFromDates } from '@/lib/daily';
import {
  fetchProgressSummary,
  type ProgressSummary,
} from '@/services/takes';
import { useAppStore } from '@/store/app-store';

export default function ProgressScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const takes = useAppStore((s) => s.takes);
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const [remote, setRemote] = useState<ProgressSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchProgressSummary()
      .then((summary) => {
        if (!cancelled) setRemote(summary);
      })
      .catch(() => {
        if (!cancelled) setRemote(null);
      });
    return () => {
      cancelled = true;
    };
  }, [takes.length]);

  const st = remote?.recorded_dates?.length
    ? streakFromDates(remote.recorded_dates)
    : streak(takes);

  const takeCount = remote?.take_count ?? takes.length;
  const avg =
    remote?.avg_duration_secs ??
    (takes.length
      ? Math.round(takes.reduce((s, t) => s + t.secs, 0) / takes.length)
      : 0);
  const last10 = takes.slice(-10);
  const strengths = STEPS.map((s) => ({
    s,
    v: remote?.room_averages
      ? Number(remote.room_averages[s.key] ?? 0)
      : last10.length
        ? +(
            last10.reduce((a, t) => a + t.scores[s.key], 0) / last10.length
          ).toFixed(1)
        : 0,
  }));
  const weakest = strengths.reduce((a, b) => (b.v < a.v ? b : a));

  const days: { l: string; v: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    days.push({
      l: 'SMTWTFS'[d.getDay()],
      v: takes.filter((t) => t.date === k).length,
    });
  }
  const mx = Math.max(3, ...days.map((d) => d.v));
  const weekTotal = days.reduce((a, d) => a + d.v, 0);
  const base = takes[0];

  let scoreNow: number | null = remote?.recent_overall ?? null;
  let firstAvg: number | null = remote?.first_overall ?? null;
  let recentCount = remote?.recent_count ?? 0;
  if (scoreNow == null && takes.length) {
    const recent = takes.slice(-5);
    const firstF = takes.slice(0, Math.min(5, takes.length));
    recentCount = recent.length;
    scoreNow = +(
      recent.reduce((a, t) => a + overall(t.scores), 0) / recent.length
    ).toFixed(1);
    firstAvg = +(
      firstF.reduce((a, t) => a + overall(t.scores), 0) / firstF.length
    ).toFixed(1);
  }

  const stats: [string | number, string, string][] = [
    [st, 'day streak', Brand.coral],
    [takeCount, 'takes', c.text],
    [fmtTime(avg), 'avg answer', Brand.teal],
  ];

  return (
    <Screen safeBottom={false} bottomExtra={28} contentStyle={styles.content}>
      <H1>Progress</H1>

      <View style={styles.stats}>
        {stats.map(([v, l, color]) => (
          <Card key={l} style={styles.statCard}>
            <Text style={[styles.statNum, { color }]}>{v}</Text>
            <Sm style={styles.statLabel}>{l}</Sm>
          </Card>
        ))}
      </View>

      {scoreNow != null ? (
        <View style={styles.scoreNow}>
          <View>
            <Text style={styles.scoreK}>Your score now</Text>
            <Text style={styles.scoreVal}>
              {scoreNow}
              <Text style={styles.scoreOut}> /10</Text>
            </Text>
            <Text style={styles.scoreBand}>{band(scoreNow)[1]}</Text>
          </View>
          <Text style={styles.scoreBlurb}>
            Average of your last {recentCount} take
            {recentCount > 1 ? 's' : ''}.{' '}
            {takes.length > 5
              ? `Your first ${Math.min(5, takes.length)} averaged ${firstAvg}.`
              : 'Keep going to see your trend.'}
          </Text>
        </View>
      ) : null}

      <Card>
        <View style={styles.weekHead}>
          <Text style={styles.cardH}>This week</Text>
          <Sm>{weekTotal} takes</Sm>
        </View>
        <View style={styles.bars}>
          {days.map((d, i) => (
            <View key={i} style={styles.barCol}>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max(6, (d.v / mx) * 90),
                      backgroundColor: d.v ? Brand.blue : c.line,
                    },
                  ]}
                />
              </View>
              <Text style={styles.barLbl}>{d.l}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <Text style={[styles.cardH, { marginBottom: 12 }]}>
          Your R.O.O.M. strengths
        </Text>
        {takes.length ? (
          <>
            <View style={styles.strList}>
              {strengths.map(({ s, v }) => (
                <View key={s.key} style={styles.strRow}>
                  <RoomLetter step={s} size={26} />
                  <View style={styles.strName}>
                    <Text style={styles.strTitle}>{s.name}</Text>
                    <Text style={[styles.strBand, { color: band(v)[2] }]}>
                      {band(v)[1]}
                    </Text>
                  </View>
                  <View style={[styles.strTrack, { backgroundColor: s.tint }]}>
                    <View
                      style={[
                        styles.strFill,
                        { width: `${v * 10}%`, backgroundColor: s.c },
                      ]}
                    />
                  </View>
                  <Text style={styles.strVal}>{v}</Text>
                </View>
              ))}
            </View>
            <P style={{ marginTop: 12, fontSize: 13.5 }}>
              Focus next:{' '}
              <Text style={{ fontFamily: Fonts.bold, color: c.text }}>
                {weakest.s.name}.
              </Text>{' '}
              {TIPS[weakest.s.key]}
            </P>
          </>
        ) : (
          <P style={{ fontSize: 14 }}>
            Record your first take to see your strengths.
          </P>
        )}
      </Card>

      {base ? (
        <Card>
          <Text style={styles.cardH}>Your first answer</Text>
          {base.segs?.length ? (
            <View style={{ marginTop: 8 }}>
              <ColorTranscript text={base.text} segs={base.segs} />
            </View>
          ) : (
            <P style={{ marginTop: 6, fontSize: 14 }}>
              &quot;
              {base.text.slice(0, 140)}
              {base.text.length > 140 ? '…' : ''}
              &quot;
            </P>
          )}
          <Button
            title="Answer it again today"
            variant="out"
            onPress={() =>
              router.push(`/record?pid=${base.pid}&take=2`)
            }
            style={{ marginTop: 10 }}
          />
        </Card>
      ) : null}

      {takes.length ? (
        <Card>
          <Text style={[styles.cardH, { marginBottom: 8 }]}>Recent takes</Text>
          {takes
            .slice(-5)
            .reverse()
            .map((t) => {
              const p = getPrompt(t.pid, ownPrompts);
              const ov = overall(t.scores);
              return (
                <Pressable
                  key={t.id}
                  onPress={() => router.push(`/feedback?id=${t.id}`)}
                  style={styles.takeRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.takeQ}>
                      {p?.q || 'Prompt'}
                    </Text>
                    <Sm style={{ fontSize: 12 }}>
                      Take {t.take} · {t.date}
                      {t.sample ? ' · sample' : ''}
                    </Sm>
                  </View>
                  <Text style={[styles.takeScore, { color: band(ov)[2] }]}>
                    {ov}
                  </Text>
                </Pressable>
              );
            })}
        </Card>
      ) : null}
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { gap: 14 },
    stats: { flexDirection: 'row', gap: 8 },
    statCard: { flex: 1, padding: 12, alignItems: 'center' },
    statNum: { fontSize: 24, fontFamily: Fonts.extraBold },
    statLabel: { fontSize: 12, textAlign: 'center' },
    scoreNow: {
      backgroundColor: Brand.navy,
      borderRadius: 20,
      paddingVertical: 16,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    scoreK: {
      fontSize: 12,
      color: Brand.darkMuted,
      fontFamily: Fonts.bold,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    scoreVal: {
      fontSize: 38,
      fontFamily: Fonts.extraBold,
      letterSpacing: -1,
      color: Brand.white,
      lineHeight: 42,
    },
    scoreOut: { fontSize: 15, color: Brand.darkMuted },
    scoreBand: {
      fontSize: 13,
      fontFamily: Fonts.bold,
      color: '#8FE3CF',
    },
    scoreBlurb: {
      flex: 1,
      fontSize: 13.5,
      color: Brand.darkText,
      lineHeight: 20,
      fontFamily: Fonts.regular,
    },
    weekHead: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    cardH: {
      fontSize: 16,
      fontFamily: Fonts.extraBold,
      color: c.text,
    },
    bars: { flexDirection: 'row', gap: 8, marginTop: 12 },
    barCol: { flex: 1, alignItems: 'center', gap: 6 },
    barTrack: {
      width: '100%',
      height: 90,
      justifyContent: 'flex-end',
    },
    bar: { width: '100%', borderRadius: 8 },
    barLbl: {
      fontSize: 11,
      color: c.muted,
      fontFamily: Fonts.semiBold,
    },
    strList: { gap: 11 },
    strRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    strName: { width: 104 },
    strTitle: {
      fontSize: 13.5,
      fontFamily: Fonts.semiBold,
      color: c.text,
      lineHeight: 16,
    },
    strBand: { fontSize: 11, fontFamily: Fonts.bold },
    strTrack: { flex: 1, height: 10, borderRadius: 6, overflow: 'hidden' },
    strFill: { height: 10, borderRadius: 6 },
    strVal: {
      fontSize: 13,
      fontFamily: Fonts.bold,
      width: 26,
      textAlign: 'right',
      color: c.text,
    },
    takeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.line,
    },
    takeQ: {
      fontFamily: Fonts.semiBold,
      fontSize: 14,
      color: c.text,
    },
    takeScore: { fontSize: 14, fontFamily: Fonts.bold },
  });
}
