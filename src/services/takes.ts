import { fromSupabaseError } from '@/lib/errors';
import { getSupabase } from '@/lib/supabase';
import {
  deleteStorageObjects,
  isLocalMediaUri,
  isStorageObjectPath,
  uploadReportAttachment,
  uploadTakeAudio,
} from '@/services/media';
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
  // Oldest → newest so Progress / Studio math matches local append order.
  let query = getSupabase()
    .from('takes')
    .select('*')
    .eq('user_id', userId)
    .order('recorded_at', { ascending: true });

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

/** Page through all takes (oldest first). */
export async function listAllTakes(userId: string, pageSize = 200): Promise<Take[]> {
  const all: Take[] = [];
  let offset = 0;
  for (;;) {
    const page = await listTakes(userId, { limit: pageSize, offset });
    all.push(...page);
    if (page.length < pageSize) break;
    offset += pageSize;
  }
  return all;
}

export async function saveTake(userId: string, take: Take, isOwnPrompt = false) {
  let audioPath = take.audioUri ?? null;
  if (audioPath && isLocalMediaUri(audioPath)) {
    try {
      audioPath = await uploadTakeAudio(userId, take.id, audioPath);
    } catch (err) {
      // Keep the take row even if upload fails; local URI is not durable cross-device.
      console.warn('[takes] audio upload failed', err);
      audioPath = null;
    }
  } else if (audioPath && !isStorageObjectPath(audioPath)) {
    audioPath = null;
  }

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
    audio_path: audioPath,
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
  return audioPath;
}

export async function deleteAllTakes(userId: string) {
  const { data: rows, error: listErr } = await getSupabase()
    .from('takes')
    .select('audio_path')
    .eq('user_id', userId);
  if (listErr) throw fromSupabaseError(listErr, 'Could not list takes to delete');

  const { error } = await getSupabase().from('takes').delete().eq('user_id', userId);
  if (error) throw fromSupabaseError(error, 'Could not delete takes');

  await deleteStorageObjects(
    'take-audio',
    (rows ?? []).map((r) => r.audio_path).filter((p): p is string => !!p)
  );
}

export type ProgressSummary = {
  take_count: number;
  avg_duration_secs: number;
  recorded_dates: string[];
  room_averages: RoomScores;
  recent_overall: number | null;
  first_overall: number | null;
  recent_count: number;
};

function overallFromScores(scores: RoomScores): number {
  return +(
    (scores.reason + scores.organise + scores.own + scores.move) / 4
  ).toFixed(1);
}

export async function fetchProgressSummary(): Promise<ProgressSummary | null> {
  const { data, error } = await getSupabase().rpc('user_progress_summary');
  if (error) {
    // Expected until 20261203130000_end_to_end_persistence is applied.
    console.warn('[takes] progress summary', error.message);
    return null;
  }
  if (!data || typeof data !== 'object') return null;

  const raw = data as {
    take_count?: number;
    avg_duration_secs?: number;
    recorded_dates?: string[];
    room_averages?: Record<string, number>;
    recent_takes?: { scores?: Json }[];
    first_takes?: { scores?: Json }[];
  };

  const recent = Array.isArray(raw.recent_takes) ? raw.recent_takes.slice(0, 5) : [];
  const first = Array.isArray(raw.first_takes) ? raw.first_takes : [];
  const recentScores = recent.map((t) => asScores(t.scores ?? {}));
  const firstScores = first.map((t) => asScores(t.scores ?? {}));

  return {
    take_count: Number(raw.take_count ?? 0),
    avg_duration_secs: Number(raw.avg_duration_secs ?? 0),
    recorded_dates: Array.isArray(raw.recorded_dates)
      ? raw.recorded_dates.map(String)
      : [],
    room_averages: {
      reason: Number(raw.room_averages?.reason ?? 0),
      organise: Number(raw.room_averages?.organise ?? 0),
      own: Number(raw.room_averages?.own ?? 0),
      move: Number(raw.room_averages?.move ?? 0),
    },
    recent_overall: recentScores.length
      ? +(
          recentScores.reduce((a, s) => a + overallFromScores(s), 0) /
          recentScores.length
        ).toFixed(1)
      : null,
    first_overall: firstScores.length
      ? +(
          firstScores.reduce((a, s) => a + overallFromScores(s), 0) /
          firstScores.length
        ).toFixed(1)
      : null,
    recent_count: recentScores.length,
  };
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
  let attachmentPath = report.file ?? null;
  if (attachmentPath && isLocalMediaUri(attachmentPath)) {
    try {
      attachmentPath = await uploadReportAttachment(userId, attachmentPath);
    } catch (err) {
      console.warn('[reports] attachment upload failed', err);
      attachmentPath = null;
    }
  }

  const { error } = await getSupabase().from('reports').insert({
    user_id: userId,
    report_type: report.type,
    message: report.msg,
    attachment_path: attachmentPath,
  });
  if (error) throw fromSupabaseError(error, 'Could not save report');
}

export async function purgeExpiredTakesRemote(): Promise<string[]> {
  const { data, error } = await getSupabase().rpc('purge_expired_takes');
  if (error) {
    console.warn('[takes] purge expired', error.message);
    return [];
  }
  const paths = (data as { paths?: string[] } | null)?.paths;
  const list = Array.isArray(paths) ? paths.filter((p): p is string => !!p) : [];
  if (list.length) await deleteStorageObjects('take-audio', list);
  return list;
}
