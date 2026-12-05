import type { CategoryName, GoalName, RoomStepKey } from '@/types';

export type GoalContent = {
  cat: CategoryName;
  head: string;
  body: string;
  ask: string;
  ramble: string;
  room: [string, RoomStepKey][];
  cue: string;
  focus: string;
  first: string;
};

export const GOAL_LIST: [GoalName, CategoryName][] = [
  ['Job interviews', 'Interviews'],
  ['Leading meetings', 'Meetings'],
  ['Pitching ideas', 'Pitching'],
  ['Saying how I feel', 'Feelings'],
  ['Everyday conversation', 'Everyday'],
  ['Difficult conversations', 'Difficult'],
  ['Networking', 'Networking'],
  ['Speaking with confidence', 'Confidence'],
];

export const GOAL: Record<GoalName, GoalContent> = {
  'Job interviews': {
    cat: 'Interviews',
    head: 'Interviews reward a clear answer, not a long one.',
    body: 'Most interview answers ramble because people try to say everything. R.O.O.M. helps you give one strong answer they remember.',
    ask: 'Tell me about yourself.',
    ramble:
      'Um, so, I’ve done a lot of different things… I started in retail, then I sort of moved into admin, and, yeah, now I’m here…',
    room: [
      ['I’m an operations coordinator who keeps busy teams running smoothly.', 'reason'],
      ['Last year I led our office move with no missed deadlines.', 'organise'],
      ['I’m confident I can bring that here.', 'own'],
      ['That’s exactly why this role excites me.', 'move'],
    ],
    cue: 'Answer the question first, then give your proof.',
    focus: 'Answer interview questions clearly under pressure.',
    first: 'p3',
  },
  'Leading meetings': {
    cat: 'Meetings',
    head: 'In meetings, people follow the clearest voice.',
    body: 'You don’t need to talk the most. You need to say your point in a way the room can act on.',
    ask: 'Where are we on this project?',
    ramble:
      'So, there’s been a lot going on… the supplier had some issues, and we’re kind of looking at different options at the moment…',
    room: [
      ['We’re on track, with one risk: the supplier is late.', 'reason'],
      ['I’ve already lined up a backup.', 'organise'],
      ['It will keep us on schedule.', 'own'],
      ['I need your yes by Friday to use it.', 'move'],
    ],
    cue: 'Give the status first, then the one thing you need.',
    focus: 'Run meetings and give updates people can act on.',
    first: 'p6',
  },
  'Pitching ideas': {
    cat: 'Pitching',
    head: 'A great idea still needs a clear pitch.',
    body: 'If they can’t repeat your idea in one sentence, they can’t back it. R.O.O.M. makes it easy to remember.',
    ask: 'Why should we back your idea?',
    ramble:
      'So I’ve been thinking about this for a while, and there are lots of reasons, like efficiency, and costs, and also the customers, I guess…',
    room: [
      ['It cuts customer wait times from two days to two minutes.', 'reason'],
      ['Our trial proved it with real customers.', 'organise'],
      ['I know it will work at scale.', 'own'],
      ['I’m asking for six weeks to roll it out.', 'move'],
    ],
    cue: 'Say what it does for them in the first sentence.',
    focus: 'Pitch ideas people remember and back.',
    first: 'p11',
  },
  'Saying how I feel': {
    cat: 'Feelings',
    head: 'Feelings land better when they’re clear.',
    body: 'Most arguments aren’t about the feeling. They’re about how it came out. R.O.O.M. helps you say it honestly, without blaming.',
    ask: 'You’re annoyed I cancelled, aren’t you?',
    ramble:
      'No, it’s fine, honestly… I just thought, like, you always do this, so whatever.',
    room: [
      ['I felt let down when you cancelled tonight.', 'reason'],
      ['I’d cleared my evening, and it’s the third time this month.', 'organise'],
      ['I’d rather be honest than go quiet.', 'own'],
      ['Can we pick a day this week that works for us both?', 'move'],
    ],
    cue: 'Name the feeling first. Say “I felt”, not “you always”.',
    focus: 'Say how you feel clearly, without blaming.',
    first: 'f1',
  },
  'Everyday conversation': {
    cat: 'Everyday',
    head: 'The everyday moments count too.',
    body: 'Small talk, quick opinions, explaining something to a friend. Clear and warm beats clever.',
    ask: 'Can I get your quick opinion on this?',
    ramble:
      'Hmm, I mean, it’s fine, I guess… it depends what you’re going for, really, I don’t know…',
    room: [
      ['Quick answer: yes, it’s much clearer than before.', 'reason'],
      ['The headline now tells people what to do.', 'organise'],
      ['It’s a real improvement.', 'own'],
      ['I’d just move the button higher. What do you think?', 'move'],
    ],
    cue: 'One point, said simply, then hand it back.',
    focus: 'Make your point clearly in everyday conversation.',
    first: 'p14',
  },
  'Difficult conversations': {
    cat: 'Difficult',
    head: 'Hard conversations go better with a plan.',
    body: 'Saying no, owning a mistake or pushing back is easier when you know your first line and your last.',
    ask: 'Could you take this on by Friday?',
    ramble:
      'Oh, um, I mean, I’m really busy, sorry… I’m not sure, maybe I could try, but I don’t know…',
    room: [
      ['I want to help, and I can’t do it well by Friday.', 'reason'],
      ['The client report is due the same day.', 'organise'],
      ['I’d rather do it properly.', 'own'],
      ['I can have it to you by Wednesday. Does that work?', 'move'],
    ],
    cue: 'Be kind and clear. Don’t over-apologise.',
    focus: 'Say no, own mistakes and push back with care.',
    first: 'p8',
  },
  Networking: {
    cat: 'Networking',
    head: 'First impressions happen in 30 seconds.',
    body: 'When someone asks what you do, a clear answer and a good question back make you memorable.',
    ask: 'So, what do you do?',
    ramble:
      'Oh, it’s kind of complicated… I do a bit of everything really, it’s hard to explain…',
    room: [
      ['I help small teams run meetings that end with decisions.', 'reason'],
      ['One team halved their weekly meeting last month.', 'organise'],
      ['It’s work I love.', 'own'],
      ['What about you?', 'move'],
    ],
    cue: 'Say what you do in one line, then ask them back.',
    focus: 'Introduce yourself and make connections that stick.',
    first: 'p1',
  },
  'Speaking with confidence': {
    cat: 'Confidence',
    head: 'Confidence is a skill, not a personality.',
    body: 'You can know your subject well and still hesitate when everyone turns to listen. Practice makes the words come easier.',
    ask: 'What do you think?',
    ramble: 'Um, I don’t know, I think maybe it’s okay? But I might be wrong, so…',
    room: [
      ['It’s the right call.', 'reason'],
      ['It saves us a week, and we saw that on the last project.', 'organise'],
      ['I’m confident in it.', 'own'],
      ['Let’s start on Monday.', 'move'],
    ],
    cue: 'Drop “I think”. Say it like you mean it.',
    focus: 'Speak up and sound sure of what you say.',
    first: 'p17',
  },
};

export const SPEAKING_CUES = [
  'Give your main point a beat of silence after you say it.',
  'Say your first sentence slower than feels natural.',
  'One reason is stronger than three. Pick your best.',
  'End on what it means for them, not on “so yeah”.',
  'Drop “I think”. Say it like you mean it.',
  'Breathe before you answer. Two seconds sounds confident.',
  'Finish with a question to hand the room back.',
];

export const CAT_LABEL: Record<string, string> = {
  Interviews: 'Job interviews',
  Meetings: 'Leading meetings',
  Pitching: 'Pitching ideas',
  Feelings: 'Saying how I feel',
  Everyday: 'Everyday conversation',
  Difficult: 'Difficult conversations',
  Networking: 'Networking',
  Confidence: 'Speaking with confidence',
};

export function mainGoal(goals: GoalName[]) {
  return GOAL[goals[0]] || GOAL['Speaking with confidence'];
}
