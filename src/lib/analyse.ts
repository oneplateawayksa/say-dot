import { TIPS } from '@/constants/room';
import type { Prompt, RoomScores, RoomStepKey } from '@/types';

const FILLERS = ['um', 'uh', 'erm', 'er', 'like', 'basically', 'actually', 'literally'];
const FILLER_PHRASES = ['you know', 'i mean', 'kind of', 'sort of', 'so yeah', 'or whatever'];
const HEDGES = [
  'i think',
  'maybe',
  'i guess',
  'probably',
  'sorry',
  "i'm not sure",
  'im not sure',
  'just',
  'perhaps',
  'i might be wrong',
];
const CONNECTIVES = [
  'because',
  'so that',
  'for example',
  'for instance',
  'first',
  'second',
  'then',
  'which means',
  'the reason',
  "that's why",
  'thats why',
  'since',
  'this means',
  'as a result',
];
const OWN_WORDS = [
  "i'm confident",
  'im confident',
  'i believe',
  'i know',
  'definitely',
  'absolutely',
  'clearly',
  "i'm certain",
  'i recommend',
  "i'd recommend",
];
const MOVE_WORDS = [
  'which means',
  'what this means',
  'for you',
  "you'll",
  'you can',
  'next',
  "let's",
  'lets',
  "i'd suggest",
  'i suggest',
  'i recommend',
  "i'm asking",
  "so i'd",
  "so let's",
  'does that work',
  'how about you',
  'what about you',
  'what do you think',
  '?',
];
const WEAK_ENDS = [
  'so yeah',
  "that's it",
  'thats it',
  'basically',
  'yeah',
  'or something',
  'and stuff',
  'i guess',
];

export const SAMPLES = {
  1: "Um, so basically I work in operations, I think, I sort of manage a lot of different projects and, like, make sure things happen on time, so yeah, that's basically it.",
  2: "I help teams deliver projects on time. I run operations, because messy projects cost money and morale. For example, last year I led our office move with no missed deadlines. So if you ever need something launched smoothly, I'm your person. What about you?",
};

function words(t: string) {
  return t
    .toLowerCase()
    .replace(/[^a-z0-9'’?\s]/g, ' ')
    .replace(/’/g, "'")
    .split(/\s+/)
    .filter(Boolean);
}

function countPhrases(lw: string[], list: string[]) {
  const s = ' ' + lw.join(' ') + ' ';
  return list.reduce((n, ph) => n + (s.split(' ' + ph + ' ').length - 1), 0);
}

export type AnalyseResult = {
  scores: RoomScores;
  segs: (RoomStepKey | null)[];
  reasons: Record<RoomStepKey, string>;
  tip: string;
  weak: RoomStepKey;
  headline: string;
  delivery: { wpm: number; fillers: number; hedges: number; secs: number };
};

/** Temporary on-device heuristic — replaced by Deepgram + LLM when keys exist. */
export function analyse(text: string, secs: number, p: Prompt): AnalyseResult {
  const raw = text.split(/\s+/).filter(Boolean);
  const w = words(text);
  const n = w.length || 1;
  const fill = w.filter((x) => FILLERS.includes(x)).length + countPhrases(w, FILLER_PHRASES);
  const hedge = countPhrases(w, HEDGES);
  const conn = countPhrases(w, CONNECTIVES);
  const ownW = countPhrases(w, OWN_WORDS);
  const wpm = Math.round(n / (secs / 60));
  const first = w.slice(0, 12);
  const last = w.slice(-14);
  const lastStr = ' ' + last.join(' ') + ' ';
  const firstFill =
    first.filter((x) => FILLERS.includes(x)).length +
    countPhrases(first, FILLER_PHRASES) +
    countPhrases(first, HEDGES);
  const firstSentenceLen = (text.split(/[.!?]/)[0] || '')
    .split(/\s+/)
    .filter(Boolean).length;
  const startsWeak = /^(um|uh|erm|so|well|basically|i guess|okay so|like)\b/.test(
    w.slice(0, 2).join(' ')
  );

  let reason =
    9 -
    firstFill * 1.5 -
    (startsWeak ? 2 : 0) -
    (firstSentenceLen > 28 ? 1.5 : 0) -
    (n < 10 ? 3 : 0);
  let organise =
    4 + Math.min(3, conn) * 1.7 - (secs > p.s * 1.35 ? 1.5 : 0) - (n < 15 ? 2 : 0);
  let own =
    9.5 - fill * 0.9 - hedge * 1.1 + Math.min(1, ownW) - (wpm < 95 || wpm > 185 ? 1 : 0);

  const moveHit = MOVE_WORDS.some((m) =>
    m === '?'
      ? /\?\s*$/.test(text.trim()) || lastStr.includes(' what about you ')
      : lastStr.includes(' ' + m + ' ') || lastStr.includes(' ' + m)
  );
  const weakEnd = WEAK_ENDS.some((m) =>
    (' ' + w.slice(-4).join(' ') + ' ').includes(' ' + m + ' ')
  );
  let move = weakEnd ? 3 : moveHit ? 8.5 : 5;

  const clamp = (v: number) => Math.max(1, Math.min(10, Math.round(v)));
  const scores: RoomScores = {
    reason: clamp(reason),
    organise: clamp(organise),
    own: clamp(own),
    move: clamp(move),
  };

  const rn = raw.length;
  const rEnd = Math.min(
    rn,
    Math.max(
      6,
      firstSentenceLen && firstSentenceLen < rn ? firstSentenceLen : Math.round(rn * 0.3)
    )
  );
  const mStart = moveHit ? Math.max(rEnd, rn - Math.min(14, Math.round(rn * 0.3))) : rn;
  const segs: (RoomStepKey | null)[] = raw.map((tok, i) => {
    const clean = tok.toLowerCase().replace(/[^a-z']/g, '');
    if (FILLERS.includes(clean)) return null;
    if (i < rEnd) return 'reason';
    if (i >= mStart) return 'move';
    if (weakEnd && i >= rn - 4) return null;
    return 'organise';
  });

  raw.forEach((tok, i) => {
    const pair = (tok + ' ' + (raw[i + 1] || '')).toLowerCase();
    if (OWN_WORDS.some((o) => pair.startsWith(o))) {
      segs[i] = 'own';
      if (raw[i + 1]) segs[i + 1] = 'own';
    }
  });

  const order: RoomStepKey[] = ['reason', 'organise', 'own', 'move'];
  const weak = order.reduce((a, b) => (scores[b] < scores[a] ? b : a), 'reason' as RoomStepKey);
  const best = order.reduce((a, b) => (scores[b] > scores[a] ? b : a), 'reason' as RoomStepKey);
  const nice: Record<RoomStepKey, string> = {
    reason: 'Clear point.',
    organise: 'Well organised.',
    own: 'Said with conviction.',
    move: 'Strong ending.',
  };
  const fix: Record<RoomStepKey, string> = {
    reason: 'Lead with your point.',
    organise: 'Give it some order.',
    own: 'Own it more.',
    move: 'Land the ending.',
  };
  const avg = (scores.reason + scores.organise + scores.own + scores.move) / 4;
  const headline =
    avg >= 8
      ? 'That’s how you say it well.'
      : scores[best] >= 7
        ? `${nice[best]} ${fix[weak]}`
        : `Good start. ${fix[weak]}`;

  const reasons: Record<RoomStepKey, string> = {
    reason:
      n < 10
        ? 'Too short to find one clear point. Give a full answer.'
        : startsWeak || firstFill
          ? 'Your point came after a warm-up. Start with it for a 9.'
          : firstSentenceLen > 28
            ? 'Your first sentence ran long. Make your point in under 15 words.'
            : scores.reason >= 9
              ? 'Your point came in the first sentence. Spot on.'
              : 'Clear point early. Make it sharper for a 10.',
    organise:
      secs > p.s * 1.35
        ? 'It ran over time. Cut it to one reason and one example.'
        : conn >= 2
          ? scores.organise >= 9
            ? 'Point, reason and example, in a clear order.'
            : 'Good order. Make your example more specific for a 10.'
          : conn === 1
            ? 'One link between ideas. Add “for example” to give proof.'
            : 'No clear reason or example yet. Try “because…”, then “for example…”.',
    own:
      fill >= 4
        ? `${fill} filler words. Pause instead of saying “um”.`
        : hedge >= 2
          ? `${hedge} hedges like “I think”. Say it straight.`
          : fill + hedge === 0
            ? 'Direct and sure, with no hedging.'
            : 'Mostly confident. Drop the last hedge or filler for a 9.',
    move: weakEnd
      ? 'It trailed off at the end. Finish on what it means for them.'
      : moveHit
        ? 'You landed it with a next step or a question back.'
        : 'You ended on your point. Add what it means for them.',
  };

  return {
    scores,
    segs,
    reasons,
    tip: TIPS[weak],
    weak,
    headline,
    delivery: { wpm, fillers: fill, hedges: hedge, secs },
  };
}
