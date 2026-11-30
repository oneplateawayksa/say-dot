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
  addTake: (t: Take) => void;
  clearTakes: () => void;
  addOwnPrompt: (p: Prompt) => void;
  addReport: (r: Report) => void;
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
      setHydrated: (v) => set({ hydrated: v }),
      setEditingSchedule: (v) => set({ editingSchedule: v }),
      setStep: (n) => set({ step: n }),
      toggleGoal: (g) =>
        set((s) => ({
          goals: s.goals.includes(g)
            ? s.goals.filter((x) => x !== g)
            : [...s.goals, g],
        })),
      toggleDay: (d) =>
        set((s) => ({
          days: s.days.includes(d)
            ? s.days.filter((x) => x !== d)
            : [...s.days, d],
        })),
      setTime: (t) => set({ time: t }),
      setLen: (n) =>
        set({ len: n, settings: { ...get().settings, commit: n as 5 | 10 | 15 } }),
      setName: (n) => set({ name: n }),
      setMember: (v) => set({ member: v }),
      setOnboarded: (v) => set({ onboarded: v }),
      setMembershipPlan: (p) => set({ membershipPlan: p }),
      completeOnboarding: () => set({ onboarded: true, member: true }),
      bumpShuffle: () => set((s) => ({ shuffle: (s.shuffle || 0) + 1 })),
      addTake: (t) =>
        set((s) => {
          const policy =
            (s.settings.autodel as AppSettings['autodel']) ?? SET_DEF.autodel;
          return { takes: applyAutoDelete([...s.takes, t], policy) };
        }),
      clearTakes: () => set({ takes: [] }),
      addOwnPrompt: (p) => set((s) => ({ ownPrompts: [...s.ownPrompts, p] })),
      addReport: (r) => set((s) => ({ reports: [...s.reports, r] })),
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
          return next;
        }),
      getSetting: (k) =>
        (get().settings[k] ??
          (k === 'timezone' ? deviceTimezone() : SET_DEF[k])) as AppSettings[typeof k],
      resetAnnouncements: () => set({ tipsDismissed: false }),
      dismissTips: () => set({ tipsDismissed: true }),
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
        // Fresh installs / new storage key always start onboarding at step 1
        if (state && !state.onboarded && !state.editingSchedule) {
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
