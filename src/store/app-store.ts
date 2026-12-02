import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEV_AUTH_BYPASS } from '@/lib/dev-auth-bypass';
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

async function remoteAwait(
  fn: (m: typeof import('@/services/sync')) => Promise<void>
) {
  const m = await import('@/services/sync');
  await fn(m);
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
  addOwnPrompt: (p: Prompt) => void;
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
  onboarded: DEV_AUTH_BYPASS,
  step: DEV_AUTH_BYPASS ? 12 : 1,
  goals: DEV_AUTH_BYPASS ? ['Job interviews'] : [],
  days: ['Mon', 'Wed', 'Fri'],
  time: '08:30',
  len: 5,
  member: DEV_AUTH_BYPASS,
  name: DEV_AUTH_BYPASS ? 'Hasan Murtaza' : '',
  takes: [],
  coach: true,
  settings: DEV_AUTH_BYPASS ? { signin: 'Google' } : {},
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
      setHydrated: (v) => set({ hydrated: v }),
      setEditingSchedule: (v) => set({ editingSchedule: v }),
      setStep: (n) => set({ step: n }),
      toggleGoal: (g) =>
        set((s) => ({
          goals: s.goals.includes(g)
            ? s.goals.filter((x) => x !== g)
            : [...s.goals, g],
        })),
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
      setOnboarded: (v) => set({ onboarded: v }),
      setMembershipPlan: (p) => set({ membershipPlan: p }),
      completeOnboarding: () => {
        set({ onboarded: true, member: true });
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
        await remoteAwait((m) => m.syncTake(t));
      },
      clearTakes: () => {
        set({ takes: [] });
        remote((m) => m.syncClearTakes());
      },
      addOwnPrompt: (p) => {
        set((s) => ({ ownPrompts: [...s.ownPrompts, p] }));
        remote((m) => m.syncOwnPrompt(p));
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
      pruneTakes: () =>
        set((s) => ({
          takes: applyAutoDelete(
            s.takes,
            (s.settings.autodel as AppSettings['autodel']) ?? SET_DEF.autodel
          ),
        })),
      resetAll: () => set({ ...defaults, hydrated: true }),
      signOut: () => set({ onboarded: false, step: 11, member: false }),
    }),
    {
      name: 'sayitwell.v4',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (DEV_AUTH_BYPASS && state) {
          state.setOnboarded(true);
          state.setMember(true);
          state.setEditingSchedule(false);
          if (!state.name) state.setName('Hasan Murtaza');
        } else if (state && !state.onboarded && !state.editingSchedule) {
          // Fresh installs / new storage key always start onboarding at step 1
          const s = Number(state.step);
          if (!s || s < 1 || s > 12) state.setStep(1);
        }
        state?.pruneTakes();
        state?.setHydrated(true);
      },
      partialize: (s) => ({
        onboarded: s.onboarded,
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
