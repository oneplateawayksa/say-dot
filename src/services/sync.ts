import { SUPABASE_CONFIG_HINT } from '@/config/env';
import { AppError } from '@/lib/errors';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  fetchProfileBundle,
  markOnboarded,
  replaceUserGoals,
  updatePracticePlan,
  updateProfileSettings,
  upsertOnboardingProfile,
} from '@/services/profile';
import {
  deleteAllTakes,
  listAllTakes,
  listOwnPrompts,
  listReports,
  purgeExpiredTakesRemote,
  saveOwnPrompt,
  saveReport,
  saveTake,
} from '@/services/takes';
import type { AppSettings, DayName, GoalName, Prompt, Report, Take } from '@/types';
import { useAppStore } from '@/store/app-store';

/** Prefer local session (valid JWT) over getUser() network round-trip. */
async function requireSignedInUserId(): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new AppError(
      SUPABASE_CONFIG_HINT,
      'supabase_not_configured'
    );
  }
  const {
    data: { session },
  } = await getSupabase().auth.getSession();
  const userId = session?.user?.id;
  if (!userId || !session.access_token) {
    throw new AppError(
      'Sign in to save feedback to your account.',
      'auth_required'
    );
  }
  return userId;
}

async function optionalUserId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const {
      data: { session },
    } = await getSupabase().auth.getSession();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function pullRemoteStateIntoStore(): Promise<boolean> {
  const userId = await optionalUserId();
  if (!userId) return false;

  // Honour server-side retention before pulling history.
  await purgeExpiredTakesRemote();

  const bundle = await fetchProfileBundle(userId);
  const [takes, ownPrompts, reports] = await Promise.all([
    listAllTakes(userId),
    listOwnPrompts(userId),
    listReports(userId),
  ]);

  const store = useAppStore.getState();
  const remoteOnboarded = bundle.profile.onboarded && bundle.member;
  useAppStore.setState({
    name: bundle.profile.display_name || store.name,
    goals: bundle.goals,
    days: bundle.days,
    time: bundle.time,
    len: bundle.len,
    member: bundle.member,
    membershipPlan: bundle.membershipPlan,
    onboarded: remoteOnboarded,
    // Reinstall / new device: restore device tour flag from backend profile
    onboardingComplete:
      store.onboardingComplete ||
      remoteOnboarded ||
      bundle.profile.onboarded,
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
  const userId = await optionalUserId();
  if (!userId) return;

  const s = useAppStore.getState();
  await upsertOnboardingProfile({
    userId,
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
  const userId = await optionalUserId();
  if (!userId) return;
  await pushOnboardingToRemote();
  await markOnboarded(userId);
}

export async function syncTake(take: Take): Promise<string | null> {
  const userId = await requireSignedInUserId();
  return saveTake(userId, take);
}

export async function syncGoals(goals: GoalName[]): Promise<void> {
  const userId = await optionalUserId();
  if (!userId) return;
  await replaceUserGoals(goals);
}

export async function syncClearTakes(): Promise<void> {
  const userId = await requireSignedInUserId();
  await deleteAllTakes(userId);
}

export async function syncOwnPrompt(prompt: Prompt, audience?: string): Promise<void> {
  const userId = await requireSignedInUserId();
  await saveOwnPrompt(userId, prompt, audience);
}

export async function syncReport(report: Report): Promise<void> {
  const userId = await requireSignedInUserId();
  await saveReport(userId, report);
}

export async function syncSettingsPatch(
  patch: Partial<AppSettings> & { tipsDismissed?: boolean; shuffle?: number; name?: string }
): Promise<void> {
  const userId = await optionalUserId();
  if (!userId) return;

  await updateProfileSettings(userId, {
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
  const userId = await optionalUserId();
  if (!userId) return;
  await updatePracticePlan(userId, patch);
}

export async function syncPurgeExpiredTakes(): Promise<void> {
  const userId = await optionalUserId();
  if (!userId) return;
  await purgeExpiredTakesRemote();
}
