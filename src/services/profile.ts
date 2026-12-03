import { fromSupabaseError } from '@/lib/errors';
import { getSupabase } from '@/lib/supabase';
import type { AppSettings, DayName, GoalName } from '@/types';
import type { Database } from '@/types/database';

export type ProfileBundle = {
  profile: Database['public']['Tables']['profiles']['Row'];
  goals: GoalName[];
  days: DayName[];
  time: string;
  len: number;
  member: boolean;
  membershipPlan: 'year' | 'month';
};

export async function fetchProfileBundle(userId: string): Promise<ProfileBundle> {
  const supabase = getSupabase();

  const [profileRes, goalsRes, planRes, subRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase
      .from('user_goals')
      .select('goal_name, sort_order')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
    supabase.from('practice_plans').select('*').eq('user_id', userId).maybeSingle(),
    supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .in('status', ['trialing', 'active', 'past_due'])
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profileRes.error) {
    throw fromSupabaseError(profileRes.error, 'Could not load profile');
  }

  const membershipActive =
    !!subRes.data &&
    (subRes.data.status === 'trialing' || subRes.data.status === 'active');

  return {
    profile: profileRes.data,
    goals: (goalsRes.data ?? []).map((g) => g.goal_name as GoalName),
    days: ((planRes.data?.days ?? ['Mon', 'Wed', 'Fri']) as DayName[]),
    time: planRes.data?.reminder_time ?? '08:30',
    len: planRes.data?.session_len_mins ?? 5,
    member: membershipActive,
    membershipPlan: (subRes.data?.plan as 'year' | 'month') ?? 'year',
  };
}

export async function upsertOnboardingProfile(input: {
  userId: string;
  displayName: string;
  goals: GoalName[];
  days: DayName[];
  time: string;
  len: number;
  settings: Partial<AppSettings>;
  signinProvider?: AppSettings['signin'];
  onboarded?: boolean;
}) {
  const supabase = getSupabase();
  const {
    userId,
    displayName,
    goals,
    days,
    time,
    len,
    settings,
    signinProvider,
    onboarded,
  } = input;

  const { error: profileErr } = await supabase.from('profiles').upsert({
    id: userId,
    display_name: displayName,
    timezone: settings.timezone ?? 'UTC',
    appearance: settings.appearance ?? 'Light',
    voice: settings.voice ?? 'System',
    commit_mins: (settings.commit as 5 | 10 | 15) ?? (len as 5 | 10 | 15),
    autodel_policy: settings.autodel ?? 'Keep',
    signin_provider: signinProvider ?? settings.signin ?? null,
    onboarded: onboarded ?? false,
  });
  if (profileErr) throw fromSupabaseError(profileErr, 'Could not save profile');

  await replaceUserGoals(goals);

  const { error: planErr } = await supabase.from('practice_plans').upsert({
    user_id: userId,
    days,
    reminder_time: time,
    session_len_mins: len as 5 | 10 | 15,
  });
  if (planErr) throw fromSupabaseError(planErr, 'Could not save practice plan');
}

export async function updateProfileSettings(
  userId: string,
  patch: Partial<{
    display_name: string;
    timezone: string;
    appearance: AppSettings['appearance'];
    voice: AppSettings['voice'];
    commit_mins: AppSettings['commit'];
    autodel_policy: AppSettings['autodel'];
    signin_provider: AppSettings['signin'];
    tips_dismissed: boolean;
    shuffle: number;
    onboarded: boolean;
  }>
) {
  const { error } = await getSupabase().from('profiles').update(patch).eq('id', userId);
  if (error) throw fromSupabaseError(error, 'Could not update settings');
}

export async function updatePracticePlan(
  userId: string,
  patch: { days?: DayName[]; time?: string; len?: number }
) {
  const { error } = await getSupabase()
    .from('practice_plans')
    .upsert({
      user_id: userId,
      ...(patch.days ? { days: patch.days } : {}),
      ...(patch.time ? { reminder_time: patch.time } : {}),
      ...(patch.len ? { session_len_mins: patch.len as 5 | 10 | 15 } : {}),
    });
  if (error) throw fromSupabaseError(error, 'Could not update practice plan');
}

export async function markOnboarded(userId: string) {
  const { error } = await getSupabase()
    .from('profiles')
    .update({ onboarded: true })
    .eq('id', userId);
  if (error) throw fromSupabaseError(error, 'Could not complete onboarding');
}

export async function replaceUserGoals(goals: GoalName[]) {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('replace_user_goals', {
    p_goals: goals,
  });
  if (!error) return;

  // Fallback before the persistence migration is applied on the project.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) throw fromSupabaseError(error, 'Could not save goals');

  const { error: delErr } = await supabase
    .from('user_goals')
    .delete()
    .eq('user_id', userId);
  if (delErr) throw fromSupabaseError(delErr, 'Could not reset goals');

  if (!goals.length) return;
  const { error: insertErr } = await supabase.from('user_goals').insert(
    goals.map((goal_name, sort_order) => ({
      user_id: userId,
      goal_name,
      sort_order,
    }))
  );
  if (insertErr) throw fromSupabaseError(insertErr, 'Could not save goals');
}
