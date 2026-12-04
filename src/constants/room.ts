import { Colors } from '@/constants/theme';
import type { RoomStepKey } from '@/types';

export type RoomStep = {
  key: RoomStepKey;
  l: string;
  name: string;
  c: string;
  tint: string;
  fg: string;
  dk: string;
  line: string;
};

export const STEPS: RoomStep[] = [
  {
    key: 'reason',
    l: 'R',
    name: 'Reason',
    c: Colors.blue,
    tint: '#DCE5FF',
    fg: '#fff',
    dk: '#0028A8',
    line: 'Know the one point you want them to leave with.',
  },
  {
    key: 'organise',
    l: 'O',
    name: 'Organise',
    c: Colors.sky,
    tint: '#DDF0FD',
    fg: Colors.navy,
    dk: '#0B4F86',
    line: 'Put it in order: point, why it matters, one example.',
  },
  {
    key: 'own',
    l: 'O',
    name: 'Own',
    c: Colors.teal,
    tint: '#D7F2EC',
    fg: '#fff',
    dk: '#0B5F51',
    line: 'Say it like you mean it. No apologising.',
  },
  {
    key: 'move',
    l: 'M',
    name: 'Move the room',
    c: Colors.navy,
    tint: '#E1E5EE',
    fg: '#fff',
    dk: Colors.navy,
    line: 'Land it so they feel it. End on what it means for them.',
  },
];

export const TIPS: Record<RoomStepKey, string> = {
  reason: 'Open with your point. Try starting with: “The short answer is…”',
  organise:
    'Give one reason, then one example. Use “because” and “for example” to link them.',
  own: 'Cut the hedges. Drop “I think” and “maybe”, and say your point like you mean it.',
  move: 'Don’t trail off. End by telling them what it means for them, or what should happen next.',
};

export const BANDS: [number, string, string][] = [
  [9, 'Excellent', '#0B7F6B'],
  [7, 'Strong', '#003CFA'],
  [4, 'Getting there', '#B26A00'],
  [0, 'Not yet', '#B42318'],
];

export function band(v: number): [number, string, string] {
  return BANDS.find((b) => v >= b[0]) || BANDS[3];
}

export function overall(scores: Record<RoomStepKey, number>): number {
  return +(
    (scores.reason + scores.organise + scores.own + scores.move) /
    4
  ).toFixed(1);
}

export type CatMeta = { tint: string; fg: string; icon: string };

export const CATS: Record<string, CatMeta> = {
  Interviews: { tint: '#D7F2EC', fg: '#0B5F51', icon: 'case' },
  Meetings: { tint: '#E1E5EE', fg: Colors.navy, icon: 'users' },
  Pitching: { tint: '#DCE5FF', fg: '#0028A8', icon: 'bulb' },
  Feelings: { tint: '#FFE4DC', fg: '#8A2E17', icon: 'heart' },
  Everyday: { tint: '#DDF0FD', fg: '#0B4F86', icon: 'chat' },
  Difficult: { tint: '#FFE4DC', fg: '#8A2E17', icon: 'heart' },
  Networking: { tint: '#DDF0FD', fg: '#0B4F86', icon: 'users' },
  Confidence: { tint: '#D7F2EC', fg: '#0B5F51', icon: 'star' },
};
