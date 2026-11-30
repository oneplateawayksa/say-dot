# Say It Well (`say-dot`)

Learn to say it clearly on the spot, with the **R.O.O.M.** method. Expo (SDK 58) app for iOS and Android.

This MVP ships **all documented screens and flows** with **local persistence** and **on-device heuristic feedback**. No API keys required yet — Supabase, Deepgram, OpenAI, and RevenueCat are stubbed behind service interfaces.

## Run

```bash
npm install
npx expo start
```

Then open in Expo Go, a simulator, or the web target.

## How to try the full loop

1. Complete the 12-step onboarding (pick goals → schedule → mock Apple/Google → start trial).
2. On **Studio**, tap **Start challenge** (or use a sample answer on the Record screen).
3. Read feedback → **Try take 2** → **Compare**.
4. Explore **Prompts**, **Progress**, **Profile → Settings**.

### Reset / membership

- **Profile → Reset prototype** clears local data and restarts onboarding.
- **Membership → Lapse membership (dev)** locks recording until you subscribe again (mock).

Progress is stored on-device via AsyncStorage (`sayitwell.v1`).

## Project layout

- `src/app/` — Expo Router screens (onboarding, tabs, practice loop, settings)
- `src/components/` — UI kit, nav, R.O.O.M. visuals
- `src/content/` — goals + 56 prompts
- `src/lib/analyse.ts` — temporary heuristic scorer
- `src/services/` — swappable auth / subscription / feedback
- `src/store/` — Zustand + AsyncStorage
- `.env.example` — future production keys
- `FEATURES.md` — MVP checklist vs V2 deferrals

## Stack

Expo Router · React Native · Zustand · AsyncStorage · expo-av · expo-notifications · Inter

## Next (when you have keys)

Wire `src/services/*` to Supabase Auth, RevenueCat, Deepgram STT, and OpenAI structured R.O.O.M. scoring. See Product Spec §11.
