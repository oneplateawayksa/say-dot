import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type {
  AppSettings,
  DayName,
  GoalName,
  PersistedState,
  Prompt,
  Report,
  Take,
} from '@/types';

/** Lazy import avoids circular dependency with services/sync. */
function remote(fn: (m: typeof import('@/services/sync')) => Promise<void> | void) {
  void import('@/services/sync')
    .then((m) => fn(m))
    .catch((err) => console.warn('[sync]', err));
}

async function remoteAwait<T>(
  fn: (m: typeof import('@/services/sync')) => Promise<T>
): Promise<T> {
  const m = await import('@/services/sync');
  return fn(m);
}

export function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

const SET_DEF: AppSettings = {
  voice: 'System',
  commit: 5,
  appearance: 'Light',
  autodel: 'Keep',
  signin: 'Apple',
  timezone: deviceTimezone(),
};

function retentionMs(policy: AppSettings['autodel']): number | null {
  if (policy === 'After 30 days') return 30 * 24 * 60 * 60 * 1000;
  if (policy === 'After 90 days') return 90 * 24 * 60 * 60 * 1000;
  return null;
}

export function applyAutoDelete(
  takes: Take[],
  policy: AppSettings['autodel']
): Take[] {
  const ms = retentionMs(policy);
  if (ms == null) return takes;
  const cutoff = Date.now() - ms;
  return takes.filter((t) => t.ts >= cutoff);
}

type AppStore = PersistedState & {
  hydrated: boolean;
  editingSchedule: boolean;
  setHydrated: (v: boolean) => void;
  setEditingSchedule: (v: boolean) => void;
  setStep: (n: number) => void;
  toggleGoal: (g: GoalName) => void;
  setGoals: (goals: GoalName[]) => void;
  toggleDay: (d: DayName) => void;
  setTime: (t: string) => void;
  setLen: (n: number) => void;
  setName: (n: string) => void;
  setMember: (v: boolean) => void;
  setOnboarded: (v: boolean) => void;
  setMembershipPlan: (p: 'year' | 'month') => void;
  completeOnboarding: () => void;
  bumpShuffle: () => void;
  addTake: (t: Take) => Promise<void>;
  clearTakes: () => void;
  addOwnPrompt: (p: Prompt, audience?: string) => void;
  addReport: (r: Report) => Promise<void>;
  setSetting: <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => void;
  getSetting: <K extends keyof AppSettings>(k: K) => AppSettings[K];
  resetAnnouncements: () => void;
  dismissTips: () => void;
  pruneTakes: () => void;
  resetAll: () => void;
  signOut: () => void;
};

const defaults: PersistedState = {
  onboarded: false,
  onboardingComplete: false,
  step: 1,
  goals: [],
  days: ['Mon', 'Wed', 'Fri'],
  time: '08:30',
  len: 5,
  member: false,
  name: '',
  takes: [],
  coach: true,
  settings: {},
  ownPrompts: [],
  reports: [],
  shuffle: 0,
  membershipPlan: 'year',
  tipsDismissed: false,
};

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...defaults,
      hydrated: false,
      editingSchedule: false,
      setHydrated: (v) => {
        if (!v) {
          set({ hydrated: false });
          return;
        }
        const s = get();
        const step = Number(s.step);
        // No Welcome: Goals=1 … Relationships=9, Save=10, Membership=11, Login=0
        // Prior 12-step flow (Welcome=1) shifts down when step >= 2
        let migratedStep = step;
        if (!(s.onboardingComplete || s.onboarded) && !s.editingSchedule) {
          if (step >= 2 && step <= 12) migratedStep = Math.min(11, step - 1);
        } else if (
          (s.onboardingComplete || s.onboarded) &&
          !s.member &&
          (step === 12 || step === 11)
        ) {
          migratedStep = 11;
        }

        const onboardingComplete =
          s.onboardingComplete ||
          s.onboarded ||
          migratedStep === 0 ||
          (s.onboardingComplete === false &&
            (step === 10 || step === 11 || step === 12) &&
            Boolean(s.name));
        let nextStep = migratedStep;
        if (onboardingComplete && !s.onboarded && !s.editingSchedule) {
          // Returning: login (0) or membership paywall (11)
          if (nextStep !== 0 && nextStep !== 11) nextStep = 0;
        } else if (!s.onboarded && !s.editingSchedule) {
          if (!nextStep || nextStep < 1 || nextStep > 11) nextStep = 1;
        }
        set({
          hydrated: true,
          onboardingComplete,
          step: nextStep,
        });
      },
      setEditingSchedule: (v) => set({ editingSchedule: v }),
      setStep: (n) => set({ step: n }),
      toggleGoal: (g) =>
        set((s) => {
          const goals = s.goals.includes(g)
            ? s.goals.filter((x) => x !== g)
            : [...s.goals, g];
          remote((m) => m.syncGoals(goals as GoalName[]));
          return { goals };
        }),
      setGoals: (goals) => {
        set({ goals });
        remote((m) => m.syncGoals(goals));
      },
      toggleDay: (d) => {
        set((s) => {
          const days = s.days.includes(d)
            ? s.days.filter((x) => x !== d)
            : [...s.days, d];
          remote((m) => m.syncPracticePlan({ days }));
          return { days };
        });
      },
      setTime: (t) => {
        set({ time: t });
        remote((m) => m.syncPracticePlan({ time: t }));
      },
      setLen: (n) => {
        set({
          len: n,
          settings: { ...get().settings, commit: n as 5 | 10 | 15 },
        });
        remote((m) => m.syncPracticePlan({ len: n }));
        remote((m) => m.syncSettingsPatch({ commit: n as 5 | 10 | 15 }));
      },
      setName: (n) => {
        set({ name: n });
        remote((m) => m.syncSettingsPatch({ name: n }));
      },
      setMember: (v) => set({ member: v }),
      setOnboarded: (v) =>
        set(v ? { onboarded: true, onboardingComplete: true } : { onboarded: false }),
      setMembershipPlan: (p) => set({ membershipPlan: p }),
      completeOnboarding: () => {
        set({ onboarded: true, member: true, onboardingComplete: true });
        remote((m) => m.completeOnboardingRemote());
      },
      bumpShuffle: () =>
        set((s) => {
          const shuffle = (s.shuffle || 0) + 1;
          remote((m) => m.syncSettingsPatch({ shuffle }));
          return { shuffle };
        }),
      addTake: async (t) => {
        set((s) => {
          const policy =
            (s.settings.autodel as AppSettings['autodel']) ?? SET_DEF.autodel;
          return { takes: applyAutoDelete([...s.takes, t], policy) };
        });
        const remotePath = await remoteAwait((m) => m.syncTake(t));
        if (remotePath && remotePath !== t.audioUri) {
          set((s) => ({
            takes: s.takes.map((row) =>
              row.id === t.id ? { ...row, audioUri: remotePath } : row
            ),
          }));
        }
      },
      clearTakes: () => {
        set({ takes: [] });
        remote((m) => m.syncClearTakes());
      },
      addOwnPrompt: (p, audience) => {
        set((s) => ({ ownPrompts: [...s.ownPrompts, p] }));
        remote((m) => m.syncOwnPrompt(p, audience));
      },
      addReport: async (r) => {
        set((s) => ({ reports: [...s.reports, r] }));
        await remoteAwait((m) => m.syncReport(r));
      },
      setSetting: (k, v) =>
        set((s) => {
          const settings = { ...s.settings, [k]: v };
          const next: Partial<PersistedState> = { settings };
          if (k === 'commit') next.len = v as number;
          if (k === 'voice') next.coach = v !== 'Off';
          if (k === 'autodel') {
            next.takes = applyAutoDelete(
              s.takes,
              v as AppSettings['autodel']
            );
            remote((m) => m.syncPurgeExpiredTakes());
          }
          remote((m) =>
            m.syncSettingsPatch({ [k]: v } as Partial<AppSettings>)
          );
          return next;
        }),
      getSetting: (k) =>
        (get().settings[k] ??
          (k === 'timezone' ? deviceTimezone() : SET_DEF[k])) as AppSettings[typeof k],
      resetAnnouncements: () => {
        set({ tipsDismissed: false });
        remote((m) => m.syncSettingsPatch({ tipsDismissed: false }));
      },
      dismissTips: () => {
        set({ tipsDismissed: true });
        remote((m) => m.syncSettingsPatch({ tipsDismissed: true }));
      },
      pruneTakes: () => {
        set((s) => ({
          takes: applyAutoDelete(
            s.takes,
            (s.settings.autodel as AppSettings['autodel']) ?? SET_DEF.autodel
          ),
        }));
        remote((m) => m.syncPurgeExpiredTakes());
      },
      resetAll: () => set({ ...defaults, hydrated: true }),
      // Keep onboardingComplete so logout never restarts the tour
      signOut: () =>
        set({
          onboarded: false,
          member: false,
          step: 0,
          onboardingComplete: true,
        }),
    }),
    {
      name: 'sayitwell.v4',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.pruneTakes();
        // setHydrated also migrates onboardingComplete + clamps step
        state?.setHydrated(true);
      },
      partialize: (s) => ({
        onboarded: s.onboarded,
        onboardingComplete: s.onboardingComplete,
        step: s.step,
        goals: s.goals,
        days: s.days,
        time: s.time,
        len: s.len,
        member: s.member,
        name: s.name,
        takes: s.takes,
        coach: s.coach,
        settings: s.settings,
        ownPrompts: s.ownPrompts,
        reports: s.reports,
        shuffle: s.shuffle,
        membershipPlan: s.membershipPlan,
        tipsDismissed: s.tipsDismissed,
      }),
    }
  )
);
