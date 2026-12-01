import { fromSupabaseError } from '@/lib/errors';
import { getSupabase } from '@/lib/supabase';
import type { Prompt, Report, RoomScores, RoomStepKey, Take } from '@/types';
import type { Json } from '@/types/database';

function asScores(value: Json): RoomScores {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, number>;
  return {
    reason: Number(obj.reason ?? 0),
    organise: Number(obj.organise ?? 0),
    own: Number(obj.own ?? 0),
    move: Number(obj.move ?? 0),
  };
}

function rowToTake(row: {
  id: string;
  prompt_id: string;
  take_number: number;
  recorded_on: string;
  recorded_at: string;
  duration_secs: number;
  transcript: string;
  audio_path: string | null;
  scores: Json;
  segs: Json;
  reasons: Json;
  tip: string;
  weak_step: string | null;
  headline: string;
  delivery: Json;
  notes: string[];
  baseline: boolean;
  sample: boolean;
}): Take {
  return {
    id: row.id,
    pid: row.prompt_id,
    take: row.take_number,
    date: row.recorded_on,
    ts: new Date(row.recorded_at).getTime(),
    secs: row.duration_secs,
    text: row.transcript,
    scores: asScores(row.scores),
    segs: (Array.isArray(row.segs) ? row.segs : []) as (RoomStepKey | null)[],
    reasons: (row.reasons && typeof row.reasons === 'object'
      ? row.reasons
      : {}) as Record<RoomStepKey, string>,
    tip: row.tip,
    weak: (row.weak_step as RoomStepKey) || 'reason',
    headline: row.headline,
    delivery: (row.delivery && typeof row.delivery === 'object'
      ? row.delivery
      : { wpm: 0, fillers: 0, hedges: 0, secs: row.duration_secs }) as Take['delivery'],
    notes: row.notes?.length === 4 ? row.notes : ['', '', '', ''],
    baseline: row.baseline,
    sample: row.sample,
    audioUri: row.audio_path,
  };
}

export async function listTakes(
  userId: string,
  opts?: { limit?: number; offset?: number; promptId?: string }
): Promise<Take[]> {
  let query = getSupabase()
    .from('takes')
    .select('*')
    .eq('user_id', userId)
    .order('recorded_at', { ascending: false });

  if (opts?.promptId) query = query.eq('prompt_id', opts.promptId);
  if (opts?.limit != null) query = query.limit(opts.limit);
  if (opts?.offset != null) {
    const to = (opts.offset ?? 0) + (opts.limit ?? 50) - 1;
    query = query.range(opts.offset, to);
  }

  const { data, error } = await query;
  if (error) throw fromSupabaseError(error, 'Could not load takes');
  return (data ?? []).map(rowToTake);
}

export async function saveTake(userId: string, take: Take, isOwnPrompt = false) {
  const { error } = await getSupabase().from('takes').upsert({
    id: take.id,
    user_id: userId,
    prompt_id: take.pid,
    is_own_prompt: isOwnPrompt || take.pid.startsWith('own'),
    take_number: take.take,
    recorded_on: take.date,
    recorded_at: new Date(take.ts).toISOString(),
    duration_secs: take.secs,
    transcript: take.text,
    audio_path: take.audioUri ?? null,
    scores: take.scores,
    segs: take.segs,
    reasons: take.reasons,
    tip: take.tip,
    weak_step: take.weak,
    headline: take.headline,
    delivery: take.delivery,
    notes: take.notes?.length === 4 ? take.notes : ['', '', '', ''],
    baseline: !!take.baseline,
    sample: !!take.sample,
  });
  if (error) throw fromSupabaseError(error, 'Could not save take');
}

export async function deleteAllTakes(userId: string) {
  const { error } = await getSupabase().from('takes').delete().eq('user_id', userId);
  if (error) throw fromSupabaseError(error, 'Could not delete takes');
}

export async function listOwnPrompts(userId: string): Promise<Prompt[]> {
  const { data, error } = await getSupabase()
    .from('own_prompts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw fromSupabaseError(error, 'Could not load your situations');

  return (data ?? []).map((row) => ({
    id: row.id,
    q: row.question,
    cat: row.category as Prompt['cat'],
    d: row.difficulty,
    s: row.seconds,
    opener: row.opener,
    hint: (row.hints?.length === 4
      ? row.hints
      : ['', '', '', '']) as Prompt['hint'],
    model: row.model_answer,
    own: true,
  }));
}

export async function saveOwnPrompt(userId: string, prompt: Prompt, audience?: string) {
  const { error } = await getSupabase().from('own_prompts').upsert({
    id: prompt.id,
    user_id: userId,
    question: prompt.q,
    category: prompt.cat,
    difficulty: prompt.d,
    seconds: prompt.s,
    opener: prompt.opener,
    hints: [...prompt.hint],
    model_answer: prompt.model,
    audience: audience ?? null,
  });
  if (error) throw fromSupabaseError(error, 'Could not save situation');
}

export async function listReports(userId: string): Promise<(Report & { id: string })[]> {
  const { data, error } = await getSupabase()
    .from('reports')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw fromSupabaseError(error, 'Could not load reports');
  return (data ?? []).map((row) => ({
    id: row.id,
    type: row.report_type,
    msg: row.message,
    file: row.attachment_path ?? undefined,
    at: row.created_at,
  }));
}

export async function saveReport(userId: string, report: Report) {
  const { error } = await getSupabase().from('reports').insert({
    user_id: userId,
    report_type: report.type,
    message: report.msg,
    attachment_path: report.file ?? null,
  });
  if (error) throw fromSupabaseError(error, 'Could not save report');
}
