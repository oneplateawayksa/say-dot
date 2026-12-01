import { isSupabaseConfigured } from '@/lib/supabase';
import { authService } from '@/services/auth';
import {
  fetchProfileBundle,
  markOnboarded,
  updatePracticePlan,
  updateProfileSettings,
  upsertOnboardingProfile,
} from '@/services/profile';
import {
  deleteAllTakes,
  listOwnPrompts,
  listReports,
  listTakes,
  saveOwnPrompt,
  saveReport,
  saveTake,
} from '@/services/takes';
import type { AppSettings, DayName, GoalName, Prompt, Report, Take } from '@/types';
import { useAppStore } from '@/store/app-store';

export async function pullRemoteStateIntoStore(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const user = await authService.getUser();
  if (!user) return false;

  const bundle = await fetchProfileBundle(user.id);
  const [takes, ownPrompts, reports] = await Promise.all([
    listTakes(user.id, { limit: 200 }),
    listOwnPrompts(user.id),
    listReports(user.id),
  ]);

  const store = useAppStore.getState();
  useAppStore.setState({
    name: bundle.profile.display_name || store.name,
    goals: bundle.goals,
    days: bundle.days,
    time: bundle.time,
    len: bundle.len,
    member: bundle.member,
    membershipPlan: bundle.membershipPlan,
    onboarded: bundle.profile.onboarded && bundle.member,
    tipsDismissed: bundle.profile.tips_dismissed,
    shuffle: bundle.profile.shuffle,
    coach: bundle.profile.voice !== 'Off',
    settings: {
      ...store.settings,
      voice: bundle.profile.voice,
      commit: bundle.profile.commit_mins,
      appearance: bundle.profile.appearance,
      autodel: bundle.profile.autodel_policy,
      signin: bundle.profile.signin_provider ?? store.settings.signin,
      timezone: bundle.profile.timezone,
    },
    takes,
    ownPrompts,
    reports: reports.map(({ type, msg, file, at }) => ({ type, msg, file, at })),
  });

  return true;
}

export async function pushOnboardingToRemote(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;

  const s = useAppStore.getState();
  await upsertOnboardingProfile({
    userId: user.id,
    displayName: s.name,
    goals: s.goals as GoalName[],
    days: s.days as DayName[],
    time: s.time,
    len: s.len,
    settings: s.settings,
    signinProvider: s.settings.signin,
    onboarded: false,
  });
}

export async function completeOnboardingRemote(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;
  await pushOnboardingToRemote();
  await markOnboarded(user.id);
}

export async function syncTake(take: Take): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;
  await saveTake(user.id, take);
}

export async function syncClearTakes(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;
  await deleteAllTakes(user.id);
}

export async function syncOwnPrompt(prompt: Prompt, audience?: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;
  await saveOwnPrompt(user.id, prompt, audience);
}

export async function syncReport(report: Report): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;
  await saveReport(user.id, report);
}

export async function syncSettingsPatch(
  patch: Partial<AppSettings> & { tipsDismissed?: boolean; shuffle?: number; name?: string }
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;

  await updateProfileSettings(user.id, {
    ...(patch.name != null ? { display_name: patch.name } : {}),
    ...(patch.timezone != null ? { timezone: patch.timezone } : {}),
    ...(patch.appearance != null ? { appearance: patch.appearance } : {}),
    ...(patch.voice != null ? { voice: patch.voice } : {}),
    ...(patch.commit != null ? { commit_mins: patch.commit } : {}),
    ...(patch.autodel != null ? { autodel_policy: patch.autodel } : {}),
    ...(patch.signin != null ? { signin_provider: patch.signin } : {}),
    ...(patch.tipsDismissed != null ? { tips_dismissed: patch.tipsDismissed } : {}),
    ...(patch.shuffle != null ? { shuffle: patch.shuffle } : {}),
  });
}

export async function syncPracticePlan(patch: {
  days?: DayName[];
  time?: string;
  len?: number;
}): Promise<void> {
  if (!isSupabaseConfigured) return;
  const user = await authService.getUser();
  if (!user) return;
  await updatePracticePlan(user.id, patch);
}
