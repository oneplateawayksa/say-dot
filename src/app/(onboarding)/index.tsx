import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Logo } from '@/components/nav/Logo';
import { RoomLetter } from '@/components/room/RoomLetter';
import { ScoreRing } from '@/components/room/ScoreRing';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import {
  EmailAuthForm,
  EmailAuthModal,
} from '@/components/ui/EmailAuthModal';
import { Icon } from '@/components/ui/Icon';
import { Ripple } from '@/components/ui/Ripple';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, K, P, Sm } from '@/components/ui/Typography';
import { CATS, STEPS } from '@/constants/room';
import { Colors, Fonts } from '@/constants/theme';
import { GOAL_LIST, mainGoal } from '@/content/goals';
import { dailyPrompt } from '@/lib/daily';
import { toUserMessage } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { authService, type AuthProvider } from '@/services/auth';
import { subscriptionService } from '@/services/subscription';
import { pullRemoteStateIntoStore, pushOnboardingToRemote } from '@/services/sync';
import { useAppStore } from '@/store/app-store';
import type { DayName } from '@/types';

const OB_TOTAL = 11;
const MEMBERSHIP_STEP = 11;
const DAYS: DayName[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LOGIN_STEP = 0;

function ObHead({ n, label, dark }: { n: number; label: string; dark?: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.top}>
        <Logo size={28} dark={dark} />
        <Text style={[styles.cnt, dark && { color: Colors.darkMuted }]}>
          {n} / {OB_TOTAL}
        </Text>
      </View>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            {
              width: `${(n / OB_TOTAL) * 100}%`,
              backgroundColor: dark ? Colors.blue2 : Colors.blue,
            },
          ]}
        />
      </View>
      <K dark={dark}>{label}</K>
    </View>
  );
}

function ObNav({
  onBack,
  onNext,
  disabled,
  nextLabel = 'Continue',
  dark,
}: {
  onBack: () => void;
  onNext: () => void;
  disabled?: boolean;
  nextLabel?: string;
  dark?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Button title="Back" variant="ghost" dark={dark} onPress={onBack} />
      <View style={{ flex: 1 }}>
        <Button title={nextLabel} onPress={onNext} disabled={disabled} />
      </View>
    </View>
  );
}

function StatCard({
  num,
  color,
  text,
}: {
  num: string;
  color: string;
  text: string;
}) {
  return (
    <View>
      <Text style={[styles.statNum, { color }]}>{num}</Text>
      <Text style={styles.statText}>{text}</Text>
    </View>
  );
}

export default function OnboardingScreen() {
  const { toast } = useToast();
  const { session } = useAuth();
  const step = useAppStore((s) => s.step);
  const goals = useAppStore((s) => s.goals);
  const days = useAppStore((s) => s.days);
  const time = useAppStore((s) => s.time);
  const len = useAppStore((s) => s.len);
  const name = useAppStore((s) => s.name);
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const takes = useAppStore((s) => s.takes);
  const shuffle = useAppStore((s) => s.shuffle);
  const membershipPlan = useAppStore((s) => s.membershipPlan);
  const setStep = useAppStore((s) => s.setStep);
  const toggleGoal = useAppStore((s) => s.toggleGoal);
  const toggleDay = useAppStore((s) => s.toggleDay);
  const setTime = useAppStore((s) => s.setTime);
  const setLen = useAppStore((s) => s.setLen);
  const setName = useAppStore((s) => s.setName);
  const setMembershipPlan = useAppStore((s) => s.setMembershipPlan);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const setSetting = useAppStore((s) => s.setSetting);
  const editingSchedule = useAppStore((s) => s.editingSchedule);
  const setEditingSchedule = useAppStore((s) => s.setEditingSchedule);

  const onboarded = useAppStore((s) => s.onboarded);
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  const member = useAppStore((s) => s.member);
  const [nameDraft, setNameDraft] = useState(name);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const g = mainGoal(goals);
  const firstPrompt = dailyPrompt(goals, takes, shuffle, ownPrompts);

  // Returning users never re-enter steps 1–9; first-timers stay on a valid step
  useEffect(() => {
    if (editingSchedule) return;

    const n = Number(step);
    if (onboardingComplete) {
      if (!session) {
        if (n !== LOGIN_STEP) setStep(LOGIN_STEP);
        return;
      }
      // Signed in but still needs membership — keep them on paywall
      if ((!onboarded || !member) && n !== MEMBERSHIP_STEP) {
        setStep(MEMBERSHIP_STEP);
      }
      return;
    }

    if (!onboarded) {
      if (n === LOGIN_STEP) return;
      if (!Number.isFinite(n) || n < 1 || n > MEMBERSHIP_STEP) setStep(1);
    }
  }, [
    onboarded,
    onboardingComplete,
    member,
    session,
    editingSchedule,
    step,
    setStep,
  ]);

  const rawStep = Number(step);
  const safeStep =
    rawStep === LOGIN_STEP
      ? LOGIN_STEP
      : Math.min(MEMBERSHIP_STEP, Math.max(1, rawStep || 1));
  const back = () => {
    // After the tour is done, do not walk back into steps 1–9
    if (onboardingComplete && safeStep !== LOGIN_STEP) return;
    if (safeStep === LOGIN_STEP) {
      setStep(1);
      return;
    }
    setStep(Math.max(1, safeStep - 1));
  };
  const next = (n: number) => setStep(n);

  const finishMembership = async () => {
    try {
      await pushOnboardingToRemote();
      await subscriptionService.startTrialOrSubscribe(membershipPlan);
      const restored = await subscriptionService.restore();
      if (!restored.active && isSupabaseConfigured) {
        toast('Payment received — activating membership…');
      }
      completeOnboarding();
      toast('Welcome to Say It Well');
      router.replace('/(tabs)/studio');
    } catch (err) {
      toast(toUserMessage(err, 'Could not start membership'));
    }
  };

  const finishAfterAuth = async (
    provider: AuthProvider,
    displayName: string
  ) => {
    setSetting('signin', provider);
    setAuthModalOpen(false);

    // Returning members: restore remote state and skip the paywall
    try {
      const result = await subscriptionService.restore();
      if (result.active) {
        await pullRemoteStateIntoStore();
        if (!useAppStore.getState().name?.trim() && displayName) {
          setName(displayName);
        }
        setSetting('signin', provider);
        completeOnboarding();
        toast('Welcome back');
        router.replace('/(tabs)/studio');
        return;
      }
    } catch (err) {
      console.warn('[onboarding] membership check after auth failed', err);
    }

    setName(displayName);
    await pushOnboardingToRemote();
    next(MEMBERSHIP_STEP);
  };

  const continueAuth = async (provider: AuthProvider) => {
    const displayName = nameDraft.trim() || name.trim();
    const needsName = !onboardingComplete && safeStep !== LOGIN_STEP;
    if (needsName && !displayName) {
      toast('Add your first name to save your plan.');
      return;
    }
    try {
      await authService.signIn(provider, { displayName });
      await finishAfterAuth(provider, displayName);
    } catch (err) {
      toast(toUserMessage(err, 'Sign-in failed'));
    }
  };

  const continueEmailLogin = async (email: string, password: string) => {
    const displayName = nameDraft.trim() || name.trim();
    const needsName = !onboardingComplete && safeStep !== LOGIN_STEP;
    if (needsName && !displayName) {
      toast('Add your first name to save your plan.');
      return;
    }
    setAuthLoading(true);
    try {
      await authService.signInWithPassword(email, password);
      await finishAfterAuth('Email', displayName);
    } catch (err) {
      toast(toUserMessage(err, 'Sign-in failed'));
    } finally {
      setAuthLoading(false);
    }
  };

  const continueEmailSignUp = async (
    email: string,
    password: string,
    formName: string
  ) => {
    const displayName = formName.trim() || nameDraft.trim();
    if (!displayName) {
      toast('Add your first name to save your plan.');
      return;
    }
    setAuthLoading(true);
    try {
      await authService.signUpWithPassword(email, password, { displayName });
      setNameDraft(displayName);
      await finishAfterAuth('Email', displayName);
    } catch (err) {
      toast(toUserMessage(err, 'Could not create account'));
    } finally {
      setAuthLoading(false);
    }
  };

  /* 0 · Log in (returning members) */
  if (safeStep === LOGIN_STEP) {
    return (
      <Screen>
        <StatusBar style="dark" />
        <View style={styles.top}>
          <Logo size={28} />
          <Text style={styles.cnt}>Log in</Text>
        </View>
        <H1>Welcome back.</H1>
        <P>Sign in to pick up your practice plan and recordings.</P>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmailAuthForm
            inline
            initialMode="login"
            displayName={nameDraft}
            loading={authLoading}
            onLogin={continueEmailLogin}
            onSignUp={continueEmailSignUp}
          />
        </View>
        <Button
          title="Continue with Apple"
          variant="black"
          onPress={() => continueAuth('Apple')}
        />
        <Button
          title="Continue with Google"
          variant="out"
          onPress={() => continueAuth('Google')}
        />
        <Pressable
          onPress={() => {
            if (onboardingComplete) {
              useAppStore.setState({
                onboarded: false,
                onboardingComplete: false,
              });
            }
            next(1);
          }}
          style={styles.loginLinkRow}
        >
        </Pressable>
        {!onboardingComplete ? (
          <Button title="Back" variant="ghost" onPress={back} />
        ) : null}
      </Screen>
    );
  }

  /* 1 · Goals */
  if (safeStep === 1) {
    return (
      <Screen>
        <ObHead n={1} label="Your goals" />
        <H1>What are your goals?</H1>
        <P style={{ marginTop: -6 }}>
          Choose the moments that matter to you. Your first choice shapes your
          plan.
        </P>
        <View style={styles.list}>
          {GOAL_LIST.map(([goal, cat]) => {
            const on = goals.includes(goal);
            const cc = CATS[cat];
            return (
              <Pressable
                key={goal}
                onPress={() => toggleGoal(goal)}
                style={[
                  styles.goalRow,
                  on && { borderWidth: 2, borderColor: cc.fg },
                ]}
              >
                <View
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: cc.fg,
                  }}
                />
                <Text style={styles.goalLabel}>{goal}</Text>
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 7,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? cc.fg : cc.tint,
                  }}
                >
                  {on ? <Icon name="check" color="#fff" size={15} strokeWidth={3} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flex: 1 }} />
        <Button
          title="Continue"
          onPress={() => next(2)}
          disabled={!goals.length}
        />
        <Pressable
          onPress={() => next(LOGIN_STEP)}
          style={styles.loginLinkRow}
        >
          <Text style={styles.loginLinkText}>
            Already have an account?{' '}
            <Text style={styles.loginLink}>Log in</Text>
          </Text>
        </Pressable>
      </Screen>
    );
  }

  /* 2 · Goal-specific */
  if (safeStep === 2) {
    const cc = CATS[g.cat];
    return (
      <Screen pale>
        <ObHead n={2} label={`Your goal · ${goals[0] || ''}`} />
        <H1>{g.head}</H1>
        <P style={{ marginTop: -6 }}>{g.body}</P>
        <Card style={{ borderRadius: 24, borderWidth: 0, gap: 10 }}>
          <K style={{ color: cc.fg }}>They ask</K>
          <View style={[styles.bubble, { alignSelf: 'flex-start', backgroundColor: '#E1E5EE' }]}>
            <Text style={styles.bubbleText}>{g.ask}</Text>
          </View>
          <K style={{ marginTop: 4 }}>Without a plan</K>
          <View
            style={[
              styles.bubble,
              {
                alignSelf: 'flex-end',
                backgroundColor: '#fff',
                borderWidth: 1.5,
                borderColor: '#B5C8DA',
                borderStyle: 'dashed',
              },
            ]}
          >
            <Text style={[styles.bubbleText, { color: Colors.muted, fontFamily: Fonts.medium }]}>
              {g.ramble}
            </Text>
          </View>
          <K style={{ marginTop: 4, color: Colors.blue }}>With R.O.O.M.</K>
          <Text style={styles.roomLine}>
            {g.room.map(([t, k], i) => {
              const st = STEPS.find((x) => x.key === k)!;
              return (
                <Text
                  key={i}
                  style={{
                    backgroundColor: st.tint,
                    color: Colors.navy,
                    borderBottomWidth: 2.5,
                    borderBottomColor: st.c,
                  }}
                >
                  {t}{' '}
                </Text>
              );
            })}
          </Text>
        </Card>
        {goals.length > 1 ? (
          <Sm>Also in your plan: {goals.slice(1).join(', ')}.</Sm>
        ) : null}
        <View style={{ flex: 1 }} />
        <ObNav onBack={back} onNext={() => next(3)} />
      </Screen>
    );
  }

  /* 3 · Method */
  if (safeStep === 3) {
    return (
      <Screen dark>
        <StatusBar style="light" />
        <Ripple size={400} style={{ right: -120, top: -40 }} opacity={0.7} />
        <ObHead n={3} label="The method" dark />
        <H1 dark>Give every answer some R.O.O.M.</H1>
        <View style={styles.list}>
          {STEPS.map((s) => (
            <View key={s.key} style={styles.methodRow}>
              <RoomLetter step={s} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={styles.methodName}>{s.name}</Text>
                <Text style={styles.methodLine}>{s.line}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <ObNav onBack={back} onNext={() => next(4)} nextLabel="Got it" dark />
      </Screen>
    );
  }

  /* 4 · 56% */
  if (safeStep === 4) {
    return (
      <Screen pale>
        <ObHead n={4} label="You’re not alone" />
        <H1>It’s a familiar feeling.</H1>
        <Card style={{ borderRadius: 24, borderWidth: 0, padding: 20 }}>
          <View style={styles.dotGrid}>
            {Array.from({ length: 10 }, (_, row) => (
              <View key={row} style={styles.dotRow}>
                {Array.from({ length: 10 }, (_, col) => {
                  const i = row * 10 + col;
                  return (
                    <View
                      key={i}
                      style={[
                        styles.dot,
                        {
                          backgroundColor:
                            i < 56 ? Colors.blue : Colors.line,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            ))}
          </View>
          <View style={{ marginTop: 16 }}>
            <StatCard
              num="56%"
              color={Colors.blue}
              text="of British adults surveyed said public speaking scared them at least a little."
            />
          </View>
        </Card>
        <View style={{ flex: 1 }} />
        <ObNav onBack={back} onNext={() => next(5)} />
      </Screen>
    );
  }

  /* 5 · 90% */
  if (safeStep === 5) {
    return (
      <Screen>
        <ObHead n={5} label="Your first exercise" />
        <H1>Here’s the good news.</H1>
        <Card style={{ borderRadius: 24, padding: 22 }}>
          <StatCard
            num="90%"
            color={Colors.blue}
            text="reduction in speaking anxiety reported in our team’s research."
          />
          <View style={{ marginTop: 20, gap: 12 }}>
            <View>
              <Text style={styles.barLabel}>Speaking anxiety · before</Text>
              <View style={[styles.anxietyBar, { backgroundColor: Colors.coral }]} />
            </View>
            <View>
              <View style={styles.barLabelRow}>
                <Text style={styles.barLabel}>After practice</Text>
                <Text style={[styles.barLabel, { color: Colors.teal }]}>−90%</Text>
              </View>
              <View style={[styles.anxietyBar, { backgroundColor: '#EEF2F7' }]}>
                <View
                  style={{
                    width: '10%',
                    height: 16,
                    borderRadius: 9,
                    backgroundColor: Colors.teal,
                  }}
                />
              </View>
            </View>
          </View>
        </Card>
        <P>
          Anxiety drops when you know what comes next. That’s what R.O.O.M. gives
          you.
        </P>
        <View style={{ flex: 1 }} />
        <ObNav
          onBack={back}
          onNext={() => next(6)}
          nextLabel="Ready to fix this"
        />
      </Screen>
    );
  }

  /* 6 · Preview feedback (Feelings-aware) */
  if (safeStep === 6) {
    const previewScores = [9, 8, 7, 9];
    const isFeelings = goals[0] === 'Saying how I feel';
    const tip = isFeelings
      ? 'You named the feeling clearly. Next time, finish by asking for what you need.'
      : 'Great ending. Next time, slow down on your first line.';
    return (
      <Screen dark>
        <StatusBar style="light" />
        <Ripple size={360} style={{ left: -100, bottom: 40 }} opacity={0.6} />
        <ObHead n={6} label="How it works" dark />
        <H1 dark>Speak. Hear it back. Get better.</H1>
        <P dark style={{ marginTop: -6 }}>
          Every answer you record gets instant R.O.O.M. feedback, like this:
        </P>
        <View style={styles.previewCard}>
          <View style={styles.ringsRow}>
            {STEPS.map((st, i) => (
              <ScoreRing
                key={st.key}
                step={st}
                value={previewScores[i]}
                size={50}
                showBand
              />
            ))}
          </View>
          <Text style={styles.scaleKey}>
            9–10 Excellent · 7–8 Strong · 4–6 Getting there · 1–3 Not yet
          </Text>
          <Text style={styles.previewAsk}>{g.ask}</Text>
          <Text style={styles.roomLine}>
            {g.room.map(([t, k], i) => {
              const st = STEPS.find((x) => x.key === k)!;
              return (
                <Text
                  key={i}
                  style={{
                    backgroundColor: st.tint,
                    color: Colors.navy,
                    borderBottomWidth: 2.5,
                    borderBottomColor: st.c,
                  }}
                >
                  {t}{' '}
                </Text>
              );
            })}
          </Text>
          <View style={styles.tipBox}>
            <Text style={styles.tipText}>
              <Text style={{ fontFamily: Fonts.bold, color: Colors.tipFg }}>
                Coach tip:{' '}
              </Text>
              {tip}
            </Text>
          </View>
        </View>
        <Text style={styles.lockNote}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="lock" color={Colors.darkMuted} size={18} />
            <Text style={{ color: Colors.darkText, fontSize: 13.5, flex: 1 }}>
              Recording unlocks when you become a member.
            </Text>
          </View>
        </Text>
        <View style={{ flex: 1 }} />
        <ObNav onBack={back} onNext={() => next(7)} dark />
      </Screen>
    );
  }

  /* 7 · Schedule */
  if (safeStep === 7) {
    return (
      <Screen>
        <ObHead n={7} label="Practice schedule" />
        <H1>Make room for practice.</H1>
        <P style={{ marginTop: -6 }}>
          Choose practice days and a reminder time. Five minutes is enough to
          hear a difference.
        </P>
        <View style={styles.daysRow}>
          {DAYS.map((d) => {
            const on = days.includes(d);
            return (
              <Pressable
                key={d}
                onPress={() => toggleDay(d)}
                style={[styles.dayBtn, on && styles.dayOn]}
              >
                <Text style={[styles.dayText, on && { color: '#fff' }]}>{d}</Text>
              </Pressable>
            );
          })}
        </View>
        <Card style={styles.timeCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="bell" color={Colors.blue} size={20} />
            <Text style={styles.timeLabel}>Remind me at</Text>
          </View>
          <TextInput
            value={time}
            onChangeText={setTime}
            placeholder="08:30"
            placeholderTextColor={Colors.soft}
            style={styles.timeInput}
          />
        </Card>
        <Card style={styles.timeCard}>
          <Text style={styles.timeLabel}>Length</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {([5, 10, 15] as const).map((m) => (
              <Chip
                key={m}
                label={`${m} min`}
                blue={len === m}
                onPress={() => setLen(m)}
              />
            ))}
          </View>
        </Card>
        <View style={{ flex: 1 }} />
        <ObNav
          onBack={
            editingSchedule
              ? () => {
                  setEditingSchedule(false);
                  router.replace('/plan' as never);
                }
              : back
          }
          onNext={async () => {
            try {
              const { setupPracticeReminders } = await import('@/lib/reminders');
              await setupPracticeReminders(days, time, firstPrompt.q);
            } catch {
              /* optional on web / simulator */
            }
            if (editingSchedule) {
              setEditingSchedule(false);
              router.replace('/plan' as never);
              return;
            }
            next(8);
          }}
          disabled={!days.length}
          nextLabel={editingSchedule ? 'Save schedule' : 'Continue'}
        />
      </Screen>
    );
  }

  /* 8 · Confidence */
  if (safeStep === 8) {
    const L = 2 * Math.PI * 70;
    return (
      <Screen pale>
        <ObHead n={8} label="Confidence" />
        <H1>Feel more confident when you speak.</H1>
        <Card
          style={{
            borderRadius: 24,
            borderWidth: 0,
            padding: 22,
            alignItems: 'center',
          }}
        >
          <View style={{ width: 170, height: 170 }}>
            <Svg width={170} height={170} viewBox="0 0 170 170">
              <Circle
                cx={85}
                cy={85}
                r={70}
                fill="none"
                stroke="#D7F2EC"
                strokeWidth={16}
              />
              <Circle
                cx={85}
                cy={85}
                r={70}
                fill="none"
                stroke={Colors.teal}
                strokeWidth={16}
                strokeLinecap="round"
                strokeDasharray={`${(L * 0.92).toFixed(1)} ${L.toFixed(1)}`}
                rotation={-90}
                origin="85, 85"
              />
            </Svg>
            <View style={[StyleSheet.absoluteFill, styles.center]}>
              <Text style={styles.confPct}>92%</Text>
            </View>
          </View>
          <Text style={[styles.statText, { textAlign: 'center', marginTop: 14 }]}>
            of people in our team’s research reported greater confidence after
            improving their speaking skills.
          </Text>
        </Card>
        <View style={{ flex: 1 }} />
        <ObNav onBack={back} onNext={() => next(9)} />
      </Screen>
    );
  }

  /* 9 · Relationships (final HTML) */
  if (safeStep === 9) {
    return (
      <Screen>
        <ObHead n={9} label="Relationships" />
        <H1>Help someone feel heard.</H1>
        <View style={styles.relHero}>
          <Text style={styles.relTitle}>One more question.</Text>
          <Text style={styles.relBody}>
            In studies of people meeting for the first time, those who asked more
            follow-up questions were better liked.
          </Text>
        </View>
        <Card style={{ gap: 10, borderRadius: 22 }}>
          <View
            style={[
              styles.bubble,
              { alignSelf: 'flex-start', backgroundColor: '#E1E5EE' },
            ]}
          >
            <Text style={styles.bubbleText}>I just got back from Lisbon.</Text>
          </View>
          <View
            style={[
              styles.bubble,
              { alignSelf: 'flex-end', backgroundColor: Colors.blue },
            ]}
          >
            <Text style={[styles.bubbleText, { color: '#fff' }]}>
              Oh nice! What surprised you most about it?
            </Text>
          </View>
          <View style={styles.followUp}>
            <Icon name="check" color={Colors.blue} size={14} strokeWidth={3} />
            <Text
              style={{
                fontSize: 12,
                fontFamily: Fonts.bold,
                color: Colors.blue,
              }}
            >
              Follow-up question
            </Text>
          </View>
        </Card>
        <P>That’s Move the room in action: hand the conversation back.</P>
        <View style={{ flex: 1 }} />
        <ObNav onBack={back} onNext={() => next(10)} />
      </Screen>
    );
  }

  /* 10 · Save your plan */
  if (safeStep === 10) {
    return (
      <Screen>
        <ObHead n={10} label="Save progress" />
        <H1>Save your practice plan.</H1>
        <View style={styles.planCard}>
          <K dark>Focus</K>
          <Text style={styles.planFocus}>
            {goals.slice(0, 2).join(' · ') || 'Speaking with confidence'}
          </Text>
          <Text style={styles.planSub}>{g.focus}</Text>
          <View style={{ gap: 8, marginTop: 4 }}>
            <View style={styles.planCheckRow}>
              <Icon name="check" color={Colors.teal} size={16} strokeWidth={3} />
              <Text style={styles.planCheck}>
                {len} minutes · {days.join(', ')} at {time}
              </Text>
            </View>
            <View style={styles.planCheckRow}>
              <Icon name="check" color={Colors.teal} size={16} strokeWidth={3} />
              <Text style={styles.planCheck}>Starts with {firstPrompt.q}</Text>
            </View>
            <View style={styles.planCheckRow}>
              <Icon name="check" color={Colors.teal} size={16} strokeWidth={3} />
              <Text style={styles.planCheck}>
                Unlimited practice with membership
              </Text>
            </View>
          </View>
        </View>
        <View>
          <Sm style={{ fontFamily: Fonts.semiBold, marginBottom: 6 }}>
            Your first name
          </Sm>
          <TextInput
            value={nameDraft}
            onChangeText={setNameDraft}
            placeholder="e.g. Alex"
            placeholderTextColor={Colors.soft}
            style={styles.nameInput}
          />
        </View>
        <Sm>Keep your plan and compare your recordings over time.</Sm>
        <View style={{ flex: 1 }} />
        <Button
          title="Continue with Apple"
          variant="black"
          onPress={() => continueAuth('Apple')}
        />
        <Button
          title="Continue with Google"
          variant="out"
          onPress={() => continueAuth('Google')}
        />
        <Pressable
          onPress={() => setAuthModalOpen(true)}
          style={styles.loginLinkRow}
        >
          <Text style={styles.loginLinkText}>
            Prefer email?{' '}
            <Text style={styles.loginLink}>Sign up</Text>
          </Text>
        </Pressable>
        <Button title="Back" variant="ghost" onPress={back} />
        <EmailAuthModal
          visible={authModalOpen}
          initialMode="signup"
          displayName={nameDraft}
          loading={authLoading}
          onClose={() => {
            if (!authLoading) setAuthModalOpen(false);
          }}
          onLogin={continueEmailLogin}
          onSignUp={continueEmailSignUp}
        />
      </Screen>
    );
  }

  /* 11 · Membership */
  return (
    <Screen>
      <ObHead n={11} label="Membership" />
      <H1>Choose how you practise.</H1>
      <Card style={{ gap: 9 }}>
        {[
          'Unlimited prompts and practice',
          'R.O.O.M. feedback on every take',
          'Take 2 and compare',
          'Progress tracking and streaks',
        ].map((t) => (
          <View key={t} style={styles.benefit}>
            <Icon name="check" color={Colors.teal} size={18} strokeWidth={3} />
            <Text style={styles.benefitText}>{t}</Text>
          </View>
        ))}
      </Card>
      <Pressable
        onPress={() => setMembershipPlan('year')}
        style={[
          styles.planTap,
          membershipPlan === 'year' && { borderWidth: 2, borderColor: Colors.blue },
        ]}
      >
        <View style={styles.bestBadge}>
          <Text style={styles.bestBadgeText}>Best value</Text>
        </View>
        <View style={styles.planPriceRow}>
          <Text style={styles.planName}>Yearly</Text>
          <Text style={styles.planPrice}>£69.99</Text>
        </View>
        <Sm style={{ marginTop: 3 }}>£5.83 a month · 3-day free trial</Sm>
      </Pressable>
      <Pressable
        onPress={() => setMembershipPlan('month')}
        style={[
          styles.planTap,
          membershipPlan === 'month' && { borderWidth: 2, borderColor: Colors.blue },
        ]}
      >
        <View style={styles.planPriceRow}>
          <Text style={styles.planName}>Monthly</Text>
          <Text style={styles.planPrice}>£7.99</Text>
        </View>
        <Sm style={{ marginTop: 3 }}>Billed monthly · cancel anytime</Sm>
      </Pressable>
      <View style={{ flex: 1 }} />
      <Button
        title={
          membershipPlan === 'year'
            ? 'Start my 3-day free trial'
            : 'Subscribe for £7.99 a month'
        }
        onPress={finishMembership}
      />
      <Sm style={styles.legal}>
        {membershipPlan === 'year'
          ? 'Free for 3 days, then £69.99 a year. '
          : '£7.99 a month. '}
        Cancel anytime from Membership settings. Secure checkout via Stripe.
      </Sm>
      <Button
        title="Restore purchases"
        variant="ghost"
        onPress={async () => {
          try {
            const result = await subscriptionService.restore();
            if (result.active) {
              completeOnboarding();
              toast('Membership restored');
              router.replace('/(tabs)/studio');
            } else {
              toast('No active membership found for this account');
            }
          } catch (err) {
            toast(toUserMessage(err, 'Could not restore membership'));
          }
        }}
        style={{ alignSelf: 'center' }}
      />
      <Button title="Back" variant="ghost" onPress={back} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cnt: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.muted,
  },
  barTrack: {
    height: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(128,140,160,0.25)',
    overflow: 'hidden',
  },
  barFill: { height: 4, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roomChip: {
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  list: { gap: 8 },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  goalLabel: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.navy,
  },
  bubble: {
    maxWidth: '84%',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 18,
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
    lineHeight: 21,
    color: Colors.navy,
  },
  roomLine: {
    fontSize: 14.5,
    lineHeight: 26,
    fontFamily: Fonts.regular,
    color: Colors.navy,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  methodName: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: '#fff',
  },
  methodLine: {
    fontSize: 13.5,
    color: Colors.darkText,
    lineHeight: 19,
    marginTop: 2,
    fontFamily: Fonts.regular,
  },
  dotGrid: {
    width: '100%',
    gap: 6,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 999,
  },
  statNum: {
    fontSize: 64,
    fontFamily: Fonts.extraBold,
    letterSpacing: -2,
    lineHeight: 68,
  },
  statText: {
    fontSize: 16,
    lineHeight: 23,
    marginTop: 8,
    color: Colors.navy,
    fontFamily: Fonts.regular,
  },
  barLabel: {
    fontSize: 12.5,
    fontFamily: Fonts.bold,
    color: Colors.muted,
    marginBottom: 6,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  anxietyBar: { height: 16, borderRadius: 9, overflow: 'hidden' },
  previewCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 16,
    gap: 12,
  },
  ringsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  previewAsk: {
    fontSize: 12.5,
    fontFamily: Fonts.bold,
    color: Colors.muted,
  },
  scaleKey: {
    fontSize: 11,
    fontFamily: Fonts.semiBold,
    color: Colors.muted,
    textAlign: 'center',
  },
  tipBox: {
    backgroundColor: Colors.tipBg,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.navy,
    fontFamily: Fonts.regular,
  },
  lockNote: {
    fontSize: 13.5,
    color: Colors.darkText,
    fontFamily: Fonts.regular,
  },
  daysRow: { flexDirection: 'row', gap: 5 },
  dayBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  dayOn: {
    backgroundColor: Colors.blue,
    borderColor: Colors.blue,
  },
  dayText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.navy,
  },
  timeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  timeLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.navy,
  },
  timeInput: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.navy,
    minWidth: 72,
    textAlign: 'right',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  confPct: {
    fontSize: 46,
    fontFamily: Fonts.extraBold,
    letterSpacing: -1.5,
    color: Colors.teal,
  },
  relHero: {
    backgroundColor: '#DCE5FF',
    borderRadius: 24,
    padding: 22,
  },
  relTitle: {
    fontSize: 40,
    fontFamily: Fonts.extraBold,
    letterSpacing: -1.5,
    color: Colors.blue,
    lineHeight: 42,
  },
  relBody: {
    fontSize: 15.5,
    lineHeight: 22,
    marginTop: 12,
    color: Colors.navy,
    fontFamily: Fonts.regular,
  },
  planCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  followUp: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planCard: {
    backgroundColor: Colors.navy,
    borderRadius: 22,
    padding: 20,
    gap: 4,
  },
  planFocus: {
    fontSize: 21,
    fontFamily: Fonts.extraBold,
    color: '#fff',
    marginVertical: 4,
    maxWidth: 270,
  },
  planSub: {
    fontSize: 14,
    color: Colors.darkText,
    marginBottom: 12,
    fontFamily: Fonts.regular,
  },
  planCheck: {
    fontSize: 14,
    color: Colors.darkText,
    fontFamily: Fonts.regular,
  },
  nameInput: {
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: Fonts.regular,
    color: Colors.navy,
    backgroundColor: Colors.white,
  },
  loginLinkRow: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  loginLinkText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
  },
  loginLink: {
    fontFamily: Fonts.bold,
    color: Colors.blue,
  },
  benefit: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  benefitText: {
    fontSize: 14.5,
    color: Colors.navy,
    fontFamily: Fonts.regular,
  },
  planTap: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    position: 'relative',
  },
  bestBadge: {
    position: 'absolute',
    top: -13,
    right: 14,
    backgroundColor: Colors.coral,
    borderRadius: 99,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  bestBadgeText: {
    fontFamily: Fonts.extraBold,
    fontSize: 12,
    color: Colors.navy,
  },
  planPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  planName: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.navy,
  },
  planPrice: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.navy,
  },
  legal: {
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 16,
  },
});
