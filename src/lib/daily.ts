import { overall } from '@/constants/room';
import { GOAL, mainGoal } from '@/content/goals';
import { PROMPTS } from '@/content/prompts';
import type { GoalName, Prompt, Take } from '@/types';

/** Last non-baseline take under 8 — mic should reopen take 2 with the guide. */
export function weakRetakeTarget(takes: Take[]): Take | undefined {
  const last = [...takes].reverse().find((t) => !t.baseline && !t.sample);
  if (!last || last.take >= 2) return undefined;
  if (overall(last.scores) >= 8) return undefined;
  return last;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function fmtTime(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export function streakFromDates(dates: Iterable<string>) {
  const days = new Set(dates);
  let n = 0;
  const d = new Date();
  if (!days.has(todayISO())) d.setDate(d.getDate() - 1);
  while (days.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function streak(takes: Take[]) {
  return streakFromDates(takes.map((t) => t.date));
}

export function dailyPrompt(
  goals: GoalName[],
  takes: Take[],
  shuffle: number,
  ownPrompts: Prompt[] = []
): Prompt {
  const g = mainGoal(goals);
  const others = goals
    .slice(1)
    .map((x) => GOAL[x]?.cat)
    .filter(Boolean);
  const all = [...PROMPTS, ...ownPrompts];
  const main = all.filter((p) => !p.own && p.cat === g.cat);
  const extra = all.filter(
    (p) => !p.own && others.includes(p.cat) && p.cat !== g.cat
  );
  const day = Math.floor(Date.now() / 86400000);
  const done = new Set(takes.map((t) => t.pid));
  const first = all.find((p) => p.id === g.first);

  // New / switched focus: start on that goal's first prompt until practised.
  if (first && !done.has(first.id)) {
    return first;
  }

  const pool = day % 3 === 2 && extra.length ? extra : main;
  const freshInPool = pool.filter((p) => !done.has(p.id));
  if (freshInPool.length) {
    return freshInPool[(day + Math.max(shuffle, 0)) % freshInPool.length];
  }

  const combined = main.concat(extra);
  const fresh = combined.filter((p) => !done.has(p.id));
  const list = fresh.length
    ? fresh.concat(combined.filter((p) => done.has(p.id)))
    : combined.length
      ? combined
      : PROMPTS;
  return list[(day + Math.max(shuffle, 0)) % list.length] || PROMPTS[0];
}

/** Next prompt in the same category, preferring ones not yet practised. */
export function nextPromptInCategory(
  current: Prompt,
  takes: Take[],
  ownPrompts: Prompt[] = []
): Prompt {
  const all = [...PROMPTS, ...ownPrompts];
  const pool = all.filter(
    (p) => !p.own && p.cat === current.cat && p.id !== current.id
  );
  if (!pool.length) return current;
  const done = new Set(takes.map((t) => t.pid));
  const fresh = pool.filter((p) => !done.has(p.id));
  const list = fresh.length ? fresh : pool;
  return list[Math.floor(Math.random() * list.length)] || current;
}

export const CRISIS_KEYWORDS = [
  'suicide',
  'kill myself',
  'end my life',
  'self-harm',
  'self harm',
  'want to die',
];

export function isCrisisText(text: string) {
  const t = text.toLowerCase();
  return CRISIS_KEYWORDS.some((k) => t.includes(k));
}
