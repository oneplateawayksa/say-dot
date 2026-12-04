export type RoomStepKey = 'reason' | 'organise' | 'own' | 'move';

export type CategoryName =
  | 'Interviews'
  | 'Meetings'
  | 'Pitching'
  | 'Feelings'
  | 'Everyday'
  | 'Difficult'
  | 'Networking'
  | 'Confidence';

export type GoalName =
  | 'Job interviews'
  | 'Leading meetings'
  | 'Pitching ideas'
  | 'Saying how I feel'
  | 'Everyday conversation'
  | 'Difficult conversations'
  | 'Networking'
  | 'Speaking with confidence';

export type DayName = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type Prompt = {
  id: string;
  q: string;
  cat: CategoryName;
  d: number;
  s: number;
  opener: string;
  hint: [string, string, string, string];
  model: string;
  own?: boolean;
};

export type RoomScores = Record<RoomStepKey, number>;

export type Take = {
  id: string;
  pid: string;
  take: number;
  date: string;
  ts: number;
  secs: number;
  text: string;
  scores: RoomScores;
  segs: (RoomStepKey | null)[];
  reasons: Record<RoomStepKey, string>;
  tip: string;
  weak: RoomStepKey;
  headline: string;
  delivery: { wpm: number; fillers: number; hedges: number; secs: number };
  baseline?: boolean;
  sample?: boolean;
  notes: string[];
  audioUri?: string | null;
};

export type Report = {
  type: 'Feedback' | 'Report a bug';
  msg: string;
  file?: string;
  at: string;
};

export type AppSettings = {
  voice: 'System' | 'Off';
  commit: 5 | 10 | 15;
  appearance: 'Light' | 'Dark' | 'System';
  autodel: 'Keep' | 'After 30 days' | 'After 90 days';
  signin: 'Apple' | 'Google' | 'Email';
  timezone: string;
};

export type PersistedState = {
  onboarded: boolean;
  /** Device-level: onboarding tour finished; survives logout/restarts. */
  onboardingComplete: boolean;
  step: number;
  goals: GoalName[];
  days: DayName[];
  time: string;
  len: number;
  member: boolean;
  name: string;
  takes: Take[];
  coach: boolean;
  settings: Partial<AppSettings>;
  ownPrompts: Prompt[];
  reports: Report[];
  shuffle: number;
  membershipPlan: 'year' | 'month';
  tipsDismissed: boolean;
};
