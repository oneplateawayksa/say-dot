import type { Prompt } from '@/types';

export const PROMPTS: Prompt[] = [
  {
    "id": "p1",
    "q": "So, what do you do?",
    "cat": "Networking",
    "d": 1,
    "s": 30,
    "opener": "In one line, I help…",
    "hint": [
      "What you do, in one line",
      "Who it helps and why",
      "One quick example",
      "Ask them back"
    ],
    "model": "I help small teams run meetings that end with decisions. Most teams lose an hour a week to meetings that drift, so I give them a simple structure. Last month one team cut their weekly meeting in half. What about you?"
  },
  {
    "id": "p2",
    "q": "How was your weekend?",
    "cat": "Everyday",
    "d": 1,
    "s": 30,
    "opener": "Honestly, the best bit was…",
    "hint": [
      "The best moment",
      "Why it stood out",
      "One detail",
      "Ask them back"
    ],
    "model": "Honestly, the best bit was Sunday morning. I finally switched my phone off, so it felt like a proper rest. I walked by the river for two hours. How about yours?"
  },
  {
    "id": "p3",
    "q": "Tell me about yourself.",
    "cat": "Interviews",
    "d": 2,
    "s": 30,
    "opener": "The short version is…",
    "hint": [
      "Who you are now",
      "One past highlight",
      "Why it matters here",
      "Why you’re here"
    ],
    "model": "The short version is: I’m a project coordinator who loves making messy work run smoothly. Last year I led our office move without a single missed deadline. That’s exactly why this operations role excites me."
  },
  {
    "id": "p4",
    "q": "What did you think of the proposal?",
    "cat": "Meetings",
    "d": 2,
    "s": 30,
    "opener": "Overall, I liked it, because…",
    "hint": [
      "Clear verdict first",
      "Your main reason",
      "One example from it",
      "What should happen next"
    ],
    "model": "Overall, I liked it, because it finally gives customers one place to get help. The pilot data showed fewer repeat calls. So I’d suggest we approve it and review in three months."
  },
  {
    "id": "p5",
    "q": "Can you explain how that works?",
    "cat": "Everyday",
    "d": 3,
    "s": 45,
    "opener": "Think of it like…",
    "hint": [
      "The point in plain words",
      "One comparison",
      "A simple example",
      "What it means for them"
    ],
    "model": "Think of it like a library card for your money. The app keeps your spending in one place, so you see everything at once. For example, all your subscriptions show up together. Which means you can cancel the ones you forgot about."
  },
  {
    "id": "p6",
    "q": "Where are we on this project?",
    "cat": "Meetings",
    "d": 2,
    "s": 30,
    "opener": "We’re on track, with one risk…",
    "hint": [
      "Status in one line",
      "The one blocker",
      "What you’re doing about it",
      "What you need from them"
    ],
    "model": "We’re on track, with one risk: the supplier is late on parts. I’ve already lined up a backup option. So what I need from you is a yes to use it if they miss Friday."
  },
  {
    "id": "p7",
    "q": "What are the numbers on that?",
    "cat": "Meetings",
    "d": 3,
    "s": 30,
    "opener": "I don’t have the exact figure, but…",
    "hint": [
      "Admit the gap",
      "What you do know",
      "Why it’s enough for now",
      "When you’ll follow up"
    ],
    "model": "I don’t have the exact figure, but I know it’s roughly double last quarter, because the March report showed the jump. I’ll confirm the exact number by end of day."
  },
  {
    "id": "p8",
    "q": "Could you take this on by Friday?",
    "cat": "Difficult",
    "d": 3,
    "s": 45,
    "opener": "I want to help, and here’s what I can do…",
    "hint": [
      "A clear, kind no",
      "Why",
      "A real alternative",
      "The next step"
    ],
    "model": "I want to help, and I can’t do it well by Friday, because the client report is due the same day. What I can do is take it on Monday and have it to you by Wednesday. Does that work?"
  },
  {
    "id": "p9",
    "q": "Why did this go wrong?",
    "cat": "Difficult",
    "d": 4,
    "s": 60,
    "opener": "Fair question. The main cause was…",
    "hint": [
      "The main cause",
      "What led to it",
      "Own your part",
      "The fix going forward"
    ],
    "model": "Fair question. The main cause was that we skipped the final check to hit the deadline. That was my call, and I own it. From now on, nothing ships without the check, which means this won’t happen again."
  },
  {
    "id": "p10",
    "q": "I think we should just go ahead. Agreed?",
    "cat": "Meetings",
    "d": 4,
    "s": 45,
    "opener": "I see why, and I’d push back on one thing…",
    "hint": [
      "What you agree with",
      "The one point against",
      "Why it matters",
      "Suggest a next step"
    ],
    "model": "I see why, and I’d push back on one thing: we haven’t tested it with real customers. If it fails at launch, we lose their trust. So I’d suggest a one-week test first, then we go ahead."
  },
  {
    "id": "p11",
    "q": "Why should we back your idea?",
    "cat": "Pitching",
    "d": 3,
    "s": 60,
    "opener": "Because it solves…",
    "hint": [
      "The idea in one line",
      "The problem it solves",
      "Proof it works",
      "What you’re asking for"
    ],
    "model": "Because it solves the one complaint we hear most: customers waiting days for replies. A simple chat button answers the common questions instantly. In our trial, replies went from two days to two minutes. So I’m asking for six weeks to roll it out."
  },
  {
    "id": "p12",
    "q": "Pitch an idea and explain who it would help.",
    "cat": "Pitching",
    "d": 2,
    "s": 60,
    "opener": "My idea is… and it helps…",
    "hint": [
      "The idea",
      "Who it helps",
      "One example",
      "What should happen next"
    ],
    "model": "My idea is a ten-minute Friday wins meeting, and it helps new starters most. They rarely hear what’s going well. Last term, one shout-out kept a new hire from leaving. So let’s try it for a month."
  },
  {
    "id": "p13",
    "q": "What’s your biggest weakness?",
    "cat": "Interviews",
    "d": 3,
    "s": 45,
    "opener": "Honestly, it’s…",
    "hint": [
      "Name it honestly",
      "Why it happens",
      "What you’re doing about it",
      "Show the progress"
    ],
    "model": "Honestly, it’s saying yes to too much, because I like helping. I now block my week on Monday and say no to anything that doesn’t fit. Which means I deliver what I promise, on time."
  },
  {
    "id": "p14",
    "q": "Can I get your quick opinion on this?",
    "cat": "Everyday",
    "d": 1,
    "s": 30,
    "opener": "Quick answer: yes, because…",
    "hint": [
      "Your view in one line",
      "Your main reason",
      "One example",
      "What you’d do"
    ],
    "model": "Quick answer: yes, because it’s much clearer than the old version. The headline now tells people what to do. I’d just move the button higher."
  },
  {
    "id": "p15",
    "q": "How do you handle pressure?",
    "cat": "Interviews",
    "d": 3,
    "s": 45,
    "opener": "I break it down…",
    "hint": [
      "Your approach in one line",
      "Why it works",
      "A real example",
      "What it means for this role"
    ],
    "model": "I break it down into the next small step, because pressure shrinks when the step is clear. During our system outage I listed three fixes and worked through them in order. So in this role, you’d get calm, not panic."
  },
  {
    "id": "p16",
    "q": "Thanks for coming. Any final thoughts?",
    "cat": "Meetings",
    "d": 2,
    "s": 30,
    "opener": "One thing to take away…",
    "hint": [
      "One takeaway",
      "Why it matters",
      "A quick reminder",
      "The next step"
    ],
    "model": "One thing to take away: we’re all agreed on the launch date. That matters because everything else depends on it. So let’s each send our updates by Thursday."
  },
  {
    "id": "p17",
    "q": "What do you think?",
    "cat": "Confidence",
    "d": 1,
    "s": 30,
    "opener": "I’d go with…, because…",
    "hint": [
      "Your view in one line",
      "Your main reason",
      "One example",
      "What you’d do next"
    ],
    "model": "I’d go with option two, because it saves us a week. We saw the same thing on the last project. So let’s start with that on Monday."
  },
  {
    "id": "p18",
    "q": "Can you introduce yourself to the group?",
    "cat": "Confidence",
    "d": 2,
    "s": 30,
    "opener": "Hi, I’m… and I…",
    "hint": [
      "Your name and what you do",
      "Why you’re here",
      "One fun or useful detail",
      "Invite them in"
    ],
    "model": "Hi, I’m Sam and I look after customer support. I’m here because our teams overlap more than we realise. Fun fact: I’ve answered over ten thousand customer emails. Grab me after if you ever need a customer’s view."
  },
  {
    "id": "p19",
    "q": "Can you share your view on this before we decide?",
    "cat": "Confidence",
    "d": 3,
    "s": 45,
    "opener": "My view is…",
    "hint": [
      "Your view, clearly",
      "Why",
      "One example",
      "What should happen next"
    ],
    "model": "My view is that we should wait a week. We haven’t heard from customers yet, and last time that cost us. So let’s run a quick survey and decide next Friday."
  },
  {
    "id": "p20",
    "q": "Any questions or thoughts before we wrap up?",
    "cat": "Confidence",
    "d": 2,
    "s": 30,
    "opener": "One thought…",
    "hint": [
      "One clear thought",
      "Why it matters",
      "A quick example",
      "A question or next step"
    ],
    "model": "One thought: we haven’t agreed who owns the follow-up. That matters because it’s what slipped last time. Could we name an owner now?"
  },
  {
    "id": "p21",
    "q": "What brings you here today?",
    "cat": "Networking",
    "d": 1,
    "s": 30,
    "opener": "I’m here to…",
    "hint": [
      "Why you came",
      "What you hope to get",
      "One detail about you",
      "Ask them back"
    ],
    "model": "I’m here to meet people working on community projects. I run a small youth mentoring scheme and we’re looking for partners. What brought you here?"
  },
  {
    "id": "p22",
    "q": "What are you working on at the moment?",
    "cat": "Networking",
    "d": 2,
    "s": 45,
    "opener": "Right now, I’m…",
    "hint": [
      "The project in one line",
      "Why it matters",
      "One result so far",
      "Ask them back"
    ],
    "model": "Right now, I’m building a speaking app that helps people answer on the spot. It matters because so many smart people freeze. Our first users are already rambling less. What are you working on?"
  },
  {
    "id": "p23",
    "q": "So how do you two know each other?",
    "cat": "Networking",
    "d": 1,
    "s": 30,
    "opener": "We met…",
    "hint": [
      "How you met",
      "Why you clicked",
      "One quick story",
      "Bring them in"
    ],
    "model": "We met on a training course five years ago. We were the only two who asked questions, so we ended up working together. Have you done any courses with them?"
  },
  {
    "id": "p24",
    "q": "I’m not happy with how this went. What happened?",
    "cat": "Difficult",
    "d": 4,
    "s": 60,
    "opener": "You’re right to ask. What happened was…",
    "hint": [
      "Acknowledge and answer",
      "The main cause",
      "Own your part",
      "The fix and next step"
    ],
    "model": "You’re right to ask. What happened was we missed the handover, because I didn’t confirm the new date. That’s on me. I’ve set up a shared checklist so it can’t happen again, and I’ll update you on Friday."
  },
  {
    "id": "p25",
    "q": "Can you cover my shift this weekend?",
    "cat": "Difficult",
    "d": 2,
    "s": 30,
    "opener": "I can’t this weekend, but…",
    "hint": [
      "A clear, kind no",
      "Why",
      "An alternative",
      "Leave it open"
    ],
    "model": "I can’t this weekend, because I’ve got family visiting. I could swap with you next Saturday instead. Would that help?"
  },
  {
    "id": "p26",
    "q": "Give me the elevator pitch.",
    "cat": "Pitching",
    "d": 3,
    "s": 30,
    "opener": "In one line: we help…",
    "hint": [
      "What it is, in one line",
      "The problem it solves",
      "Proof",
      "The ask"
    ],
    "model": "In one line: we help nervous speakers answer clearly on the spot. Most people ramble under pressure. Our users cut their filler words in a week. We’d love you to try it."
  },
  {
    "id": "p27",
    "q": "What problem does this actually solve?",
    "cat": "Pitching",
    "d": 3,
    "s": 45,
    "opener": "It solves…",
    "hint": [
      "The problem in one line",
      "Who has it",
      "A real example",
      "What changes for them"
    ],
    "model": "It solves the twenty minutes managers lose chasing updates every day. Every team lead we spoke to has the problem. One team got back two hours a week. Which means managers can actually manage."
  },
  {
    "id": "i1",
    "q": "Why do you want this job?",
    "cat": "Interviews",
    "d": 2,
    "s": 45,
    "opener": "Because…",
    "hint": [
      "Your main reason",
      "Why it matters to you",
      "One example from your past",
      "What you’d bring"
    ],
    "model": "Because I want to build things customers actually use. In my last role I loved turning feedback into fixes. That’s exactly what this team does, and I’d bring three years of doing it."
  },
  {
    "id": "i2",
    "q": "Tell me about a time you solved a problem.",
    "cat": "Interviews",
    "d": 3,
    "s": 60,
    "opener": "A good example is when…",
    "hint": [
      "The problem in one line",
      "What you did, in order",
      "The result, with a number",
      "What it shows about you"
    ],
    "model": "A good example is when our bookings dropped by a third. I called ten customers, found the form was confusing, and simplified it to three fields. Bookings recovered within two weeks. It showed me to ask before guessing."
  },
  {
    "id": "i3",
    "q": "Where do you see yourself in five years?",
    "cat": "Interviews",
    "d": 2,
    "s": 45,
    "opener": "In five years, I’d like to…",
    "hint": [
      "Your goal in one line",
      "Why it matters",
      "How this role helps",
      "What it means for them"
    ],
    "model": "In five years, I’d like to be leading a small team. I love helping people grow. This role gives me the projects to get there, which means you’d get someone invested in staying."
  },
  {
    "id": "i4",
    "q": "Why should we hire you?",
    "cat": "Interviews",
    "d": 3,
    "s": 45,
    "opener": "Because I can…",
    "hint": [
      "Your strongest reason",
      "Proof",
      "One example",
      "The value to them"
    ],
    "model": "Because I can get messy projects back on track. I’ve done it three times in two years. My last one launched a month early. So you’d get results quickly, not just effort."
  },
  {
    "id": "i5",
    "q": "Do you have any questions for us?",
    "cat": "Interviews",
    "d": 1,
    "s": 30,
    "opener": "Yes, one…",
    "hint": [
      "One good question",
      "Why you’re asking",
      "What you’d do with the answer",
      "Thank them"
    ],
    "model": "Yes, one: what does success look like in the first ninety days? I ask because I like to start with clear goals. Thank you for your time today."
  },
  {
    "id": "m1",
    "q": "Can you give us a quick update?",
    "cat": "Meetings",
    "d": 1,
    "s": 30,
    "opener": "Quick update: …",
    "hint": [
      "Status in one line",
      "The key detail",
      "Any risk",
      "What happens next"
    ],
    "model": "Quick update: we’re ahead of schedule. Testing finished on Tuesday. The only risk is holiday cover. Next step is the launch email on Monday."
  },
  {
    "id": "m2",
    "q": "What do you need from us?",
    "cat": "Meetings",
    "d": 2,
    "s": 30,
    "opener": "One thing:…",
    "hint": [
      "The one thing you need",
      "Why",
      "By when",
      "Thank them"
    ],
    "model": "One thing: a decision on the budget by Thursday. Without it, we can’t book the venue. If we have it by then, we stay on track. Thanks, everyone."
  },
  {
    "id": "m3",
    "q": "Who should own this?",
    "cat": "Meetings",
    "d": 3,
    "s": 30,
    "opener": "I think Priya should own it, because…",
    "hint": [
      "Your recommendation",
      "Why that person",
      "How you’ll support",
      "Confirm next step"
    ],
    "model": "Priya should own it, because she built the original version. I’ll support with the data each week. Priya, are you happy to take it?"
  },
  {
    "id": "pi1",
    "q": "How is this different from what’s already out there?",
    "cat": "Pitching",
    "d": 3,
    "s": 45,
    "opener": "The difference is…",
    "hint": [
      "The difference in one line",
      "Why it matters",
      "Proof",
      "What it means for them"
    ],
    "model": "The difference is speed: ours sets up in five minutes, not five days. Busy teams won’t wait a week. Our pilot users were live before lunch. So you start getting value on day one."
  },
  {
    "id": "pi2",
    "q": "Who is this actually for?",
    "cat": "Pitching",
    "d": 2,
    "s": 30,
    "opener": "It’s for…",
    "hint": [
      "Who, specifically",
      "Their problem",
      "An example person",
      "Why now"
    ],
    "model": "It’s for new managers in their first year. They’re thrown in without training. Think of Sam, promoted last month and drowning. They need this now, not after their first bad review."
  },
  {
    "id": "pi3",
    "q": "What happens if we don’t do this?",
    "cat": "Pitching",
    "d": 4,
    "s": 45,
    "opener": "If we don’t,…",
    "hint": [
      "The cost of doing nothing",
      "Why it matters",
      "An example",
      "The decision you want"
    ],
    "model": "If we don’t, we keep losing about ten customers a month to slow replies. That adds up to a whole team’s salary each year. Last month alone we lost two big accounts. So I’d ask for a yes today."
  },
  {
    "id": "pi4",
    "q": "What will it cost, and is it worth it?",
    "cat": "Pitching",
    "d": 4,
    "s": 60,
    "opener": "It costs…, and it pays back in…",
    "hint": [
      "The cost, plainly",
      "The return",
      "Proof",
      "The ask"
    ],
    "model": "It costs twelve thousand pounds, and it pays back in six months. It saves each agent an hour a day. The pilot team proved the saving. So I’m asking for approval to start in January."
  },
  {
    "id": "e1",
    "q": "What did you think of the film?",
    "cat": "Everyday",
    "d": 1,
    "s": 30,
    "opener": "Honestly, I loved…",
    "hint": [
      "Your verdict",
      "Your main reason",
      "A favourite moment",
      "Ask them back"
    ],
    "model": "Honestly, I loved it, mostly because of the ending. The last ten minutes made me see the whole film differently. What did you make of it?"
  },
  {
    "id": "e2",
    "q": "Where should we eat tonight?",
    "cat": "Everyday",
    "d": 1,
    "s": 30,
    "opener": "Let’s go to…",
    "hint": [
      "Your pick",
      "Why",
      "One detail",
      "Check with them"
    ],
    "model": "Let’s go to the Thai place on the corner. It’s quick and it’s quiet enough to talk. Their green curry is brilliant. Does that work for you?"
  },
  {
    "id": "e3",
    "q": "How’s work going?",
    "cat": "Everyday",
    "d": 1,
    "s": 30,
    "opener": "Busy, but good:…",
    "hint": [
      "How it’s going",
      "Why",
      "One example",
      "Ask them back"
    ],
    "model": "Busy, but good: we’re launching something next week. It’s the project I’ve been on all year. Yesterday we finally got sign-off. How about you?"
  },
  {
    "id": "e4",
    "q": "Can you recommend a good book?",
    "cat": "Everyday",
    "d": 1,
    "s": 30,
    "opener": "Yes, read…",
    "hint": [
      "The book",
      "Why",
      "One detail",
      "Why they’d like it"
    ],
    "model": "Yes, read Atomic Habits. It made small changes feel doable. I started a five-minute habit and kept it for a year. You’d like it, since you’re always trying new routines."
  },
  {
    "id": "e5",
    "q": "What do you do for fun?",
    "cat": "Everyday",
    "d": 1,
    "s": 30,
    "opener": "Mostly…",
    "hint": [
      "Your main thing",
      "Why you love it",
      "A recent example",
      "Ask them back"
    ],
    "model": "Mostly I cook. It’s the one time I switch my phone off. Last weekend I made fresh pasta for the first time. What do you do to switch off?"
  },
  {
    "id": "d1",
    "q": "Why weren’t you at the meeting?",
    "cat": "Difficult",
    "d": 3,
    "s": 30,
    "opener": "You’re right, I missed it, because…",
    "hint": [
      "Acknowledge it",
      "The honest reason",
      "Own it",
      "How you’ll catch up"
    ],
    "model": "You’re right, I missed it, because I double-booked myself. That’s on me. I’ve read the notes, and I’ll send my input by two o’clock."
  },
  {
    "id": "d2",
    "q": "I don’t think this work is good enough.",
    "cat": "Difficult",
    "d": 4,
    "s": 45,
    "opener": "Thanks for being direct. What would good look like?",
    "hint": [
      "Stay calm, thank them",
      "Ask or name the gap",
      "Own your part",
      "Agree the next step"
    ],
    "model": "Thanks for being direct. I can see the analysis section is thin. That’s fair. I’ll add the customer data and send a new version by Thursday. Does that cover it?"
  },
  {
    "id": "d3",
    "q": "Why did this go over budget?",
    "cat": "Difficult",
    "d": 4,
    "s": 45,
    "opener": "It went over because…",
    "hint": [
      "The main cause",
      "What led to it",
      "What you’ve done",
      "What happens next"
    ],
    "model": "It went over because the supplier raised prices mid-project. We didn’t have a fixed-price contract, which I should have pushed for. I’ve now agreed fixed prices for phase two, so it won’t happen again."
  },
  {
    "id": "d4",
    "q": "Can I borrow some money?",
    "cat": "Difficult",
    "d": 3,
    "s": 30,
    "opener": "I’d like to help, but…",
    "hint": [
      "A kind, clear answer",
      "Why",
      "What you can do",
      "Keep the door open"
    ],
    "model": "I’d like to help, but I can’t lend money right now, because I’m saving for a move. What I can do is help you look at options this weekend. Shall we?"
  },
  {
    "id": "n1",
    "q": "How did you get into your line of work?",
    "cat": "Networking",
    "d": 2,
    "s": 45,
    "opener": "Almost by accident:…",
    "hint": [
      "The short story",
      "The turning point",
      "What you love now",
      "Ask them back"
    ],
    "model": "Almost by accident: I started answering customer emails to pay rent. Then I realised I loved fixing problems. Now I lead the whole support team. How did you get into yours?"
  },
  {
    "id": "n2",
    "q": "What’s the best part of your job?",
    "cat": "Networking",
    "d": 1,
    "s": 30,
    "opener": "The best part is…",
    "hint": [
      "The best part",
      "Why",
      "A recent example",
      "Ask them back"
    ],
    "model": "The best part is seeing people get it. When a nervous speaker nails an answer, it’s brilliant. Yesterday someone aced an interview after a week of practice. What’s yours?"
  },
  {
    "id": "n3",
    "q": "What are you hoping to do next?",
    "cat": "Networking",
    "d": 2,
    "s": 45,
    "opener": "Next, I’m hoping to…",
    "hint": [
      "Your next goal",
      "Why",
      "What you’re doing about it",
      "Ask for help or ask back"
    ],
    "model": "Next, I’m hoping to move into product. I love the customer side and want to shape what we build. I’m doing a course now. Do you know anyone in product I should talk to?"
  },
  {
    "id": "n4",
    "q": "Who would be good for me to meet here?",
    "cat": "Networking",
    "d": 1,
    "s": 30,
    "opener": "You should meet…",
    "hint": [
      "Who",
      "Why them",
      "What you know about them",
      "Offer to introduce"
    ],
    "model": "You should meet Jade by the window. She runs the startup programme you mentioned. She’s really approachable. Want me to introduce you?"
  },
  {
    "id": "c1",
    "q": "Would you like to say a few words?",
    "cat": "Confidence",
    "d": 3,
    "s": 45,
    "opener": "Thank you. Just one thing…",
    "hint": [
      "One message",
      "Why it matters",
      "A short story",
      "End warmly"
    ],
    "model": "Thank you. Just one thing: this team made a hard year feel easy. When we lost the big client, nobody blamed anyone; we just fixed it. So thank you, all of you."
  },
  {
    "id": "c2",
    "q": "Can you present this to the team?",
    "cat": "Confidence",
    "d": 3,
    "s": 60,
    "opener": "Here’s the headline:…",
    "hint": [
      "The headline",
      "Why it matters",
      "One example or number",
      "What you want them to do"
    ],
    "model": "Here’s the headline: we can halve our response time. Customers wait two days for replies right now. A simple triage rule cut it to one day in our test. So I’d like us to adopt it from Monday."
  },
  {
    "id": "c3",
    "q": "What’s your opinion on the new plan?",
    "cat": "Confidence",
    "d": 2,
    "s": 45,
    "opener": "I support it, with one change:…",
    "hint": [
      "Your position",
      "Why",
      "One example",
      "Your suggestion"
    ],
    "model": "I support it, with one change: start with one team first. A big-bang rollout is risky. Our last rollout taught us that. So let’s pilot with sales, then expand."
  },
  {
    "id": "c4",
    "q": "Can you explain your decision?",
    "cat": "Confidence",
    "d": 3,
    "s": 45,
    "opener": "I chose…, because…",
    "hint": [
      "The decision",
      "The main reason",
      "The evidence",
      "What happens next"
    ],
    "model": "I chose the cheaper supplier, because their quality scores were the same. I checked three months of delivery data. We save four thousand pounds. I’ll review it again in three months."
  },
  {
    "id": "f1",
    "q": "You’re annoyed I cancelled, aren’t you?",
    "cat": "Feelings",
    "d": 2,
    "s": 45,
    "opener": "I felt… when…",
    "hint": [
      "Name the feeling",
      "What happened",
      "Say “I felt…”, not “you always…”",
      "Ask for what you need"
    ],
    "model": "I felt hurt when the plans changed last minute. I’d already cleared the evening and was looking forward to it. I’m not blaming you — I just want to be honest. Next time, can we check before we cancel?"
  },
  {
    "id": "f2",
    "q": "Are you upset with me?",
    "cat": "Feelings",
    "d": 2,
    "s": 45,
    "opener": "A bit, yes — I felt…",
    "hint": [
      "Name the feeling",
      "What happened",
      "Own it with “I felt”",
      "Ask for what you need next"
    ],
    "model": "A bit, yes — I felt left out when the decision was made without me. I’d have liked a say because it affects my week. I’m saying this so we can fix it. Can we talk before the next one?"
  },
  {
    "id": "f3",
    "q": "Why are you being so quiet?",
    "cat": "Feelings",
    "d": 2,
    "s": 30,
    "opener": "I’ve been sitting with…",
    "hint": [
      "Name the feeling",
      "What triggered it",
      "Say it without blame",
      "Invite them in"
    ],
    "model": "I’ve been sitting with disappointment since this morning. The comment in the meeting landed harder than I expected. I’m not looking for a fight. Can we talk about it for a minute?"
  },
  {
    "id": "f4",
    "q": "Did I do something wrong?",
    "cat": "Feelings",
    "d": 2,
    "s": 45,
    "opener": "Not wrong — I felt…",
    "hint": [
      "Reassure, then name the feeling",
      "Describe what happened",
      "Use “I felt”",
      "Ask for a small change"
    ],
    "model": "Not wrong — I felt brushed off when my idea was skipped. I’d prepared for it and wanted a fair look. I’m sharing this so it doesn’t sit between us. Next time, could I get two minutes?"
  },
  {
    "id": "f5",
    "q": "You seem distant lately.",
    "cat": "Feelings",
    "d": 3,
    "s": 45,
    "opener": "You’re right — I’ve felt…",
    "hint": [
      "Name the feeling",
      "What built up",
      "Own your part",
      "Ask for connection"
    ],
    "model": "You’re right — I’ve felt overwhelmed and pulled back. Work has been heavy and I stopped checking in. That’s on me. Can we carve out twenty minutes this week?"
  },
  {
    "id": "f6",
    "q": "How did that make you feel?",
    "cat": "Feelings",
    "d": 2,
    "s": 30,
    "opener": "Honestly, I felt…",
    "hint": [
      "Name one clear feeling",
      "Link it to what happened",
      "Keep blame out",
      "Say what would help"
    ],
    "model": "Honestly, I felt embarrassed in front of the group. The joke landed on something I care about. I’m fine now, and I’d rather we leave that topic alone. Deal?"
  },
  {
    "id": "f7",
    "q": "Why didn’t you say something sooner?",
    "cat": "Feelings",
    "d": 3,
    "s": 45,
    "opener": "I held back because I felt…",
    "hint": [
      "Name the feeling that stopped you",
      "What you were protecting",
      "Own the delay",
      "Ask to reset"
    ],
    "model": "I held back because I felt anxious about making it worse. I was trying to keep the peace, and that left it unsaid. I own the delay. Can we reset and talk properly now?"
  },
  {
    "id": "f8",
    "q": "Do you still want to do this?",
    "cat": "Feelings",
    "d": 3,
    "s": 45,
    "opener": "Yes — and I need to say how I feel.",
    "hint": [
      "Lead with the feeling",
      "What has been hard",
      "What still matters",
      "Ask for one change"
    ],
    "model": "Yes — and I need to say how I feel. I’ve felt stretched and a bit resentful about the late nights. I still want this. Can we agree a cut-off time so I don’t burn out?"
  }
] as Prompt[];

export function getPrompt(id: string, own: Prompt[] = []): Prompt | undefined {
  return own.find((p) => p.id === id) || PROMPTS.find((p) => p.id === id);
}

export function allPrompts(own: Prompt[] = []): Prompt[] {
  return [...PROMPTS, ...own];
}
