import { GOAL, mainGoal } from '@/content/goals';
import { PROMPTS } from '@/content/prompts';
import type { GoalName, Prompt, Take } from '@/types';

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

  if (!shuffle && !takes.length) {
    return all.find((p) => p.id === g.first) || main[0] || PROMPTS[0];
  }
  if (!shuffle) {
    const pool = day % 3 === 2 && extra.length ? extra : main;
    return pool[day % pool.length] || PROMPTS[0];
  }
  const done = new Set(takes.map((t) => t.pid));
  const pool = main.concat(extra);
  const fresh = pool.filter((p) => !done.has(p.id));
  const list =
    fresh.length >= 3 ? fresh.concat(pool.filter((p) => done.has(p.id))) : pool;
  return list[(day + shuffle) % list.length] || PROMPTS[0];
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
