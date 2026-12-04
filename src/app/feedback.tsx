import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';

import { ColorTranscript } from '@/components/room/ColorTranscript';
import { RoomLetter } from '@/components/room/RoomLetter';
import { ScoreRing } from '@/components/room/ScoreRing';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, K, Sm } from '@/components/ui/Typography';
import { STEPS, band, overall } from '@/constants/room';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { getPrompt } from '@/content/prompts';
import { fmtTime } from '@/lib/daily';
import {
  createSignedMediaUrl,
  isLocalMediaUri,
  isStorageObjectPath,
} from '@/services/media';
import { useAppStore } from '@/store/app-store';

export default function FeedbackScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const takes = useAppStore((s) => s.takes);
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const getSetting = useAppStore((s) => s.getSetting);
  const [openDelivery, setOpenDelivery] = useState(false);
  const [openModel, setOpenModel] = useState(false);
  const [playUrl, setPlayUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const playerRef = useRef<AudioPlayer | null>(null);

  const t = useMemo(() => takes.find((x) => x.id === id), [takes, id]);
  const p = useMemo(
    () => (t ? getPrompt(t.pid, ownPrompts) : undefined),
    [t, ownPrompts]
  );
  const prev = useMemo(() => {
    if (!t) return undefined;
    return takes
      .filter((x) => x.pid === t.pid && x.ts < t.ts && !x.baseline)
      .slice(-1)[0];
  }, [takes, t]);

  useEffect(() => {
    let cancelled = false;
    async function resolveAudio() {
      if (!t?.audioUri) {
        setPlayUrl(null);
        return;
      }
      if (isLocalMediaUri(t.audioUri)) {
        setPlayUrl(t.audioUri);
        return;
      }
      if (isStorageObjectPath(t.audioUri)) {
        const signed = await createSignedMediaUrl('take-audio', t.audioUri);
        if (!cancelled) setPlayUrl(signed);
        return;
      }
      if (!cancelled) setPlayUrl(null);
    }
    void resolveAudio();
    return () => {
      cancelled = true;
      try {
        playerRef.current?.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
      setPlaying(false);
    };
  }, [t?.audioUri]);

  if (!t || !p) {
    return (
      <Screen>
        <H1>Take not found</H1>
        <Button title="Back to studio" onPress={() => router.replace('/(tabs)/studio')} />
      </Screen>
    );
  }

  const ov = overall(t.scores);
  const [, bandLabel, bandColor] = band(ov);
  const weakStep = STEPS.find((s) => s.key === t.weak)!;

  const hearCoach = () => {
    if (getSetting('voice') === 'Off') {
      toast('Coach voice is off in Settings.');
      return;
    }
    Speech.stop();
    Speech.speak(`${t.headline} ${t.tip}`, { language: 'en-GB', rate: 1 });
  };

  const playRecording = () => {
    if (!playUrl) {
      toast('No recording is available for this take.');
      return;
    }
    try {
      playerRef.current?.remove();
    } catch {
      // ignore
    }
    const player = createAudioPlayer({ uri: playUrl });
    playerRef.current = player;
    player.play();
    setPlaying(true);
    const sub = player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) {
        setPlaying(false);
        sub.remove();
      }
    });
  };

  return (
    <Screen>
      <View style={styles.top}>
        <K>
          Take {t.take} · {fmtTime(t.secs)}
        </K>
        <Pressable
          accessibilityLabel="Close"
          onPress={() => router.replace('/(tabs)/studio')}
          style={styles.close}
        >
          <Text style={styles.closeX}>×</Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.ovBox}>
          <Text style={styles.ovNum}>{ov}</Text>
          <Text style={styles.ovSub}>out of 10</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.band, { color: bandColor }]}>{bandLabel}</Text>
          <H1 size={22} style={{ marginTop: 3 }}>
            {t.headline}
          </H1>
          <Text style={styles.tipInline}>
            Coach tip · {weakStep.name}: {t.tip}
          </Text>
        </View>
      </View>

      {ov < 8 ? (
        <Text style={styles.sharpen}>Let’s sharpen it</Text>
      ) : null}

      <Card style={{ paddingHorizontal: 10, paddingTop: 16, paddingBottom: 12 }}>
        <View style={styles.rings}>
          {STEPS.map((s) => (
            <ScoreRing key={s.key} step={s} value={t.scores[s.key]} />
          ))}
        </View>
        <View style={styles.reasons}>
          {STEPS.map((s) => (
            <View key={s.key} style={styles.reasonRow}>
              <RoomLetter step={s} size={24} />
              <Text style={styles.reasonText}>
                <Text style={{ fontFamily: Fonts.bold }}>
                  {t.scores[s.key]} ·{' '}
                </Text>
                {t.reasons[s.key]}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.scale}>
          9–10 Excellent · 7–8 Strong · 4–6 Getting there · 1–3 Not yet
        </Text>
      </Card>

      {playUrl ? (
        <Button
          title={playing ? 'Playing recording…' : 'Play recording'}
          variant="out"
          onPress={playRecording}
          disabled={playing}
        />
      ) : (
        <Sm style={{ fontSize: 12 }}>
          No saved recording for this take (typed or sample answers have no audio).
        </Sm>
      )}

      <Card>
        <K style={{ marginBottom: 8 }}>What you said</K>
        <ColorTranscript text={t.text} segs={t.segs} />
      </Card>

      {ov < 8 ? (
        <Card style={styles.saidWell}>
          <Text style={styles.saidWellTitle}>Said well</Text>
          <Text style={styles.saidWellBody}>{p.model}</Text>
          <Button
            title="Practise this"
            onPress={() =>
              router.push({
                pathname: '/prepare',
                params: {
                  pid: p.id,
                  take: String(t.take + 1),
                  guide: '1',
                },
              })
            }
            style={{ marginTop: 10 }}
          />
        </Card>
      ) : null}

      <Pressable style={styles.details} onPress={() => setOpenDelivery((v) => !v)}>
        <Text style={styles.detailsTitle}>Delivery details</Text>
        {openDelivery ? (
          <Sm style={{ marginTop: 8, lineHeight: 22 }}>
            Pace: <Text style={styles.b}>{t.delivery.wpm} words a minute</Text>{' '}
            (about 130–160 feels natural){'\n'}
            Filler words: <Text style={styles.b}>{t.delivery.fillers}</Text> ·
            Hedges: <Text style={styles.b}>{t.delivery.hedges}</Text>
            {'\n'}
            Length: <Text style={styles.b}>{fmtTime(t.secs)}</Text> of{' '}
            {fmtTime(p.s)}
          </Sm>
        ) : null}
      </Pressable>

      <Pressable style={styles.details} onPress={() => setOpenModel((v) => !v)}>
        <Text style={styles.detailsTitle}>See a model answer</Text>
        {openModel ? (
          <Text style={styles.model}>{p.model}</Text>
        ) : null}
      </Pressable>

      <Sm style={{ fontSize: 12 }}>
        Prototype: feedback uses simple on-device rules. The full app uses AI
        analysis.
      </Sm>

      <View style={styles.row}>
        <Button
          title="Hear coach"
          variant="out"
          left={<Icon name="volume" color={c.text} size={19} />}
          onPress={hearCoach}
          style={{ width: 'auto', flex: undefined, paddingHorizontal: 14 }}
        />
        {prev ? (
          <View style={{ flex: 1 }}>
            <Button
              title="Compare takes"
              onPress={() =>
                router.push({
                  pathname: '/compare',
                  params: { a: prev.id, b: t.id },
                })
              }
            />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <Button
              title={`Try take ${t.take + 1}`}
              onPress={() =>
                router.push({
                  pathname: '/prepare',
                  params: {
                    pid: p.id,
                    take: String(t.take + 1),
                    guide: ov < 8 ? '1' : '0',
                  },
                })
              }
            />
          </View>
        )}
      </View>

      {prev ? (
        <Button
          title="Try another take"
          variant="ghost"
          onPress={() =>
            router.push({
              pathname: '/record',
              params: { pid: p.id, take: String(t.take + 1) },
            })
          }
          style={{ alignSelf: 'center' }}
        />
      ) : null}
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    top: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    close: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeX: {
      fontSize: 24,
      color: c.text,
      lineHeight: 26,
      fontFamily: Fonts.medium,
    },
    hero: { flexDirection: 'row', gap: 14, alignItems: 'center' },
    ovBox: {
      width: 86,
      height: 86,
      borderRadius: 22,
      backgroundColor: Brand.navy,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ovNum: {
      fontSize: 30,
      fontFamily: Fonts.extraBold,
      color: Brand.white,
      letterSpacing: -0.8,
      lineHeight: 32,
    },
    ovSub: {
      fontSize: 11,
      color: Brand.darkMuted,
      fontFamily: Fonts.bold,
      marginTop: 3,
    },
    band: {
      fontSize: 12,
      fontFamily: Fonts.extraBold,
      letterSpacing: 1,
      textTransform: 'uppercase',
    },
    tipInline: {
      marginTop: 8,
      fontSize: 13.5,
      lineHeight: 19,
      color: c.muted,
      fontFamily: Fonts.regular,
    },
    sharpen: {
      fontFamily: Fonts.extraBold,
      fontSize: 18,
      color: c.text,
      letterSpacing: -0.3,
    },
    saidWell: { gap: 4 },
    saidWellTitle: {
      fontFamily: Fonts.extraBold,
      fontSize: 16,
      color: c.text,
    },
    saidWellBody: {
      fontFamily: Fonts.regular,
      fontSize: 15,
      lineHeight: 22,
      color: c.text,
    },
    rings: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    reasons: {
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: c.line,
      gap: 8,
      paddingHorizontal: 6,
    },
    reasonRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    reasonText: {
      flex: 1,
      fontSize: 13.5,
      lineHeight: 19,
      color: c.text,
      fontFamily: Fonts.regular,
    },
    scale: {
      fontSize: 11.5,
      color: c.muted,
      marginTop: 10,
      paddingHorizontal: 6,
      fontFamily: Fonts.regular,
    },
    tip: {
      backgroundColor: c.tipBg,
      borderRadius: 18,
      padding: 14,
      flexDirection: 'row',
      gap: 12,
    },
    tipHead: {
      fontFamily: Fonts.extraBold,
      color: c.tipFg,
      fontSize: 14.5,
    },
    tipBody: {
      fontSize: 14,
      lineHeight: 20,
      marginTop: 2,
      color: c.text,
      fontFamily: Fonts.regular,
    },
    details: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      paddingVertical: 12,
      paddingHorizontal: 16,
    },
    detailsTitle: {
      fontFamily: Fonts.bold,
      fontSize: 14,
      color: c.text,
    },
    model: {
      fontSize: 14,
      marginTop: 8,
      color: c.text,
      lineHeight: 21,
      fontFamily: Fonts.regular,
    },
    b: { fontFamily: Fonts.bold, color: c.text },
    row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  });
}
