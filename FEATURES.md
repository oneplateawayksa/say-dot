# Say It Well — MVP feature checklist

Mapped to Product Spec §5 / §13. Status: **done** for this local/mock build.

## Onboarding

| # | Screen | Status |
|---|--------|--------|
| 1 | Welcome (dark) | done |
| 2 | Your goals (multi-select) | done |
| 3 | Goal page ×7 | done |
| 4 | The method (dark) | done |
| 5 | You’re not alone (56%) | done |
| 6 | Here’s the good news (90%) | done |
| 7 | How it works (no mic) | done |
| 8 | Practice schedule + reminder permission | done |
| 9 | Confidence (92%) | done |
| 10 | Help someone feel heard | done |
| 11 | Save plan + mock Apple/Google | done |
| 12 | Membership paywall (mock) | done |

## App (subscribers)

| Screen | Status |
|--------|--------|
| Studio (daily challenge, cue, situations, own) | done |
| My practice plan | done |
| Own situation (+ crisis signpost) | done |
| Prompts (search, filters, 56 prompts) | done |
| Prepare (optional R.O.O.M. notes) | done |
| Recording (waveform, timer, sample/typed fallback) | done |
| Feedback (scores, transcript, tip, delivery) | done |
| Compare takes | done |
| Progress | done |
| Profile | done |
| Settings | done |
| Give feedback | done |
| Quick tour | done |
| Terms / Privacy | done |

## Backend (Supabase)

| Area | Status |
|------|--------|
| Schema + RLS + storage migrations | done |
| Auth (Google/Apple OAuth, email OTP) | done (needs project keys) |
| Profile / goals / plan / takes / reports sync | done |
| Take audio upload to Storage + signed playback | done |
| Live goal sync + progress summary RPC + auto-delete purge | done |
| Stripe Checkout + webhooks + portal | done (needs Stripe secrets) |
| Deepgram STT / OpenAI scoring | deferred (on-device heuristics + OpenAI STT edge function) |
| App Store IAP / RevenueCat | deferred (see docs/BACKEND.md) |

Setup: `docs/BACKEND.md`

## Deferred (V2 / later)

- Deepgram STT, OpenAI R.O.O.M. scoring
- RevenueCat / App Store IAP (for store distribution)
- Coach branded TTS, share clip, drills, weekly challenge
- Live R.O.O.M. while recording, voice prosody, AI practice partner
