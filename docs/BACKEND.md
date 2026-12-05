# Say Dot — Supabase Backend Guide

## Overview

The Expo app talks to Supabase for:

- Authentication (Google / Apple OAuth, email magic link)
- Profiles, goals, practice plans, takes, own prompts, reports
- Stripe Checkout subscriptions via Edge Functions + webhooks
- Storage buckets for avatars, take audio, report attachments

Catalog prompts (`src/content/prompts.ts`) stay in the app as static content.

## 1. Environments

One codebase, two isolated public configurations. `EXPO_PUBLIC_APP_ENV` selects the set:

| | Development | Production |
|---|---|---|
| Flag | `EXPO_PUBLIC_APP_ENV=development` | `EXPO_PUBLIC_APP_ENV=production` |
| EAS profile | `development` and `preview` | `production` |
| Supabase | `EXPO_PUBLIC_DEV_SUPABASE_URL` / `EXPO_PUBLIC_DEV_SUPABASE_ANON_KEY` | `EXPO_PUBLIC_PROD_SUPABASE_URL` / `EXPO_PUBLIC_PROD_SUPABASE_ANON_KEY` |
| Google Web client | `EXPO_PUBLIC_DEV_GOOGLE_WEB_CLIENT_ID` | `EXPO_PUBLIC_PROD_GOOGLE_WEB_CLIENT_ID` |
| Scheme | `saydot` | `saydot` |
| Android package | `com.sayitwell.app.dev` | `com.sayitwell.app` |
| iOS bundle id | `com.sayitwell.app.dev` | `com.sayitwell.app` |

`src/config/env.ts` is the only app module that reads environment variables. Native scheme, package, bundle id, and intent filters come from the same resolver in `app.config.js`.

Unprefixed `EXPO_PUBLIC_SUPABASE_*` and `EXPO_PUBLIC_GOOGLE_*` values are a legacy fallback, used only when **neither** the development nor the production value is set. After you set either side, the other environment will not reuse those values.

Stripe secret keys, webhook secrets, the Google client secret, and the Supabase service role key are **not** app configuration. Set them with `supabase secrets set` on the matching Supabase project. Never give them an `EXPO_PUBLIC_` name.

Local development uses `.env` with `EXPO_PUBLIC_APP_ENV=development`. Production builds read the EAS **production** environment (`eas.json` sets the flag). Changing the scheme or application id requires a new native build; an existing binary keeps the scheme it was compiled with.

Create a project for each environment at [https://supabase.com/dashboard](https://supabase.com/dashboard), copy the project URL and anon/publishable key into the matching variables, then link and push:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

## 2. Google OAuth (native Android + browser fallback)

The Android app uses **native Google Sign-In** (`@react-native-google-signin/google-signin`) and exchanges the Google **ID token** with Supabase via `signInWithIdToken`. Apple (and Google outside a native build) still use the browser OAuth flow (`signInWithOAuth`).

### Google Cloud Console

Create a separate OAuth client set for each environment. Do not point the development app at the production Android client.

1. **Web application** client (required for that environment)
   - Authorized redirect URI:

   ```text
   https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
   ```

   - Put this Client ID in `EXPO_PUBLIC_DEV_GOOGLE_WEB_CLIENT_ID` or `EXPO_PUBLIC_PROD_GOOGLE_WEB_CLIENT_ID`.
   - Put the same Client ID **and** Client Secret in that project's Supabase **Authentication → Providers → Google**. The secret never goes in the app.

2. **Android** client (required for the native account picker)
   - Package name: `com.sayitwell.app`
   - SHA-1 certificate fingerprints (add every signing key you use):

   | Build | Keystore | SHA-1 |
   |-------|----------|-------|
   | Local Expo/`android/app` debug | `android/app/debug.keystore` | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` |
   | Machine default debug | `~/.android/debug.keystore` | `FA:E2:F4:2B:0C:1A:8D:8A:2D:F4:A7:03:D6:AF:77:27:E9:59:43:69` |
   | EAS preview / internal (`eas build`) | EAS Android keystore | `4D:6C:5C:9A:17:3C:A4:94:DB:E1:6A:83:EF:0D:C3:29:B3:A3:22:E1` |
   | Play upload or app signing | Play Console → App integrity | *(add those SHA-1s too)* |

3. **iOS** client (optional until you ship iOS Google Sign-In)
   - Bundle ID: `com.sayitwell.app`
   - Set `EXPO_PUBLIC_DEV_GOOGLE_IOS_CLIENT_ID` or `EXPO_PUBLIC_PROD_GOOGLE_IOS_CLIENT_ID`. The reversed URL scheme is derived from the client ID when `EXPO_PUBLIC_*_GOOGLE_IOS_URL_SCHEME` is omitted.

Consent screen / scopes: keep `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`.

### Supabase Google provider

On **each** project, **Authentication → Providers → Google**:

- Enable Google.
- **Client IDs**: comma-separated list of that environment’s **Web**, **Android**, and (if any) **iOS** client IDs. Web client first.
- **Client Secret**: that environment’s Web client secret only.
- Enable **Skip nonce check** for native `@react-native-google-signin/google-signin` (Original module) ID-token sign-in.

### Supabase redirect allow-list

Browser OAuth uses PKCE and appends `sb_flow_id` to the callback, so allow-list entries must be wildcards. Exact URLs stop matching once that query parameter is added.

On **each** project, **Authentication → URL Configuration**:

- Site URL: `saydot://`
- Redirect URLs:

```text
saydot://**
exp://**
exps://**
```

The installed app and the Stripe return function both use `saydot`. Expo Go uses `exp://`. Add `saydotdev://**` only after you set `EXPO_PUBLIC_DEV_APP_SCHEME=saydotdev`, rebuild the native app, and redeploy `stripe-return`.

Paths the app actually opens:

- `saydot://auth/callback` — OAuth and magic-link return
- `…/membership/success` — Checkout success
- `…/membership/cancel` — Checkout cancel
- `…/membership` — billing portal return

These links are registered as Android intent filters and iOS URL schemes for the scheme of that build. They open the app when it is in the foreground, backgrounded, or not running. Expo Go still uses `exp://` and cannot register `saydot` / `saydotdev`.

### Apple

On **iOS**, the app uses **native** Sign in with Apple (`expo-apple-authentication` → Supabase `signInWithIdToken`). On **Android** (and when native Apple is unavailable), it falls back to the browser OAuth flow (`signInWithOAuth`) and `saydot://auth/callback`.

In Supabase → **Authentication → Providers → Apple**:

1. Enable Sign in with Apple.
2. **Client IDs** (comma-separated), Services ID **first** if you use OAuth:
   - Services ID (web/OAuth), e.g. `com.sayitwell.app.web`
   - Native App ID / bundle ID: `com.sayitwell.app`
   - Expo Go (optional, for testing): `host.exp.Exponent`
   - Example: `com.sayitwell.app.web,com.sayitwell.app,host.exp.Exponent`
3. **Secret Key (for OAuth)** — required for Android/web OAuth only. Generate a JWT from your Apple `.p8` signing key (valid ≤ 6 months):

```bash
npm run apple:generate-secret -- --team-id YOUR_TEAM_ID --services-id com.sayitwell.app.web --key-path "../AuthKey_XXXXXXXXXX.p8"
```

Paste the printed JWT into the Secret Key field. Rotate before expiry (calendar reminder every ~5–6 months). Native iOS `signInWithIdToken` does not use this secret, but still needs the bundle ID listed under Client IDs.

Apple Developer prerequisites: App ID with Sign in with Apple, Services ID with Website URLs `wfomwyssaloclmlqdeee.supabase.co` and redirect `https://wfomwyssaloclmlqdeee.supabase.co/auth/v1/callback`, and a Sign in with Apple key (`.p8`).

## 3. Firebase Cloud Messaging (Android push)

The Firebase project **sayitwell** (same Google Cloud project as Google Sign-In) backs Android remote push with **native FCM device tokens** (not Expo push tokens). Notifications are sent directly through FCM HTTP v1 from the `send-practice-reminders` Edge Function.

Native FCM tokens require a **development or production build** with `google-services.json` embedded. Expo Go cannot register your app’s FCM tokens; tray entries will also show as “Expo Go” while you test there.

### One-time console setup

1. Firebase Console → Project settings → **General** → Android app `com.sayitwell.app` → download `google-services.json` into the repo root (already wired in `app.json`).
2. Project settings → **Cloud Messaging** → enable **Firebase Cloud Messaging API (V1)**.
3. Project settings → **Service accounts** → Generate new private key → save as `sayitwell-firebase-adminsdk.json` (gitignored).
4. Store that key on the matching Supabase project (used by the Edge Function):

```bash
npm run fcm:set-secret
```

5. Rebuild the Android binary so `google-services.json` is embedded (`eas build -p android` or `npx expo run:android`).

Optional: `npm run fcm:upload-credentials` still uploads the same key to EAS if you ever need Expo’s push relay again. It is **not** required for the native FCM path.

### App behaviour

- On sign-in / reminder setup, the app requests notification permission, obtains a **native device push token** via `getDevicePushTokenAsync` (FCM on Android), and upserts it into `public.push_tokens`. Legacy `ExponentPushToken[...]` rows for that user are removed.
- Local weekly reminders still schedule on-device as an offline fallback (they appear under the app name in a native build, under Expo Go only when running inside Expo Go).
- Edge Function `send-practice-reminders` sends remote pushes through **FCM HTTP v1** for users whose local `reminder_time` matches now (using `profiles.timezone`).

```bash
npx supabase db push
npx supabase secrets set --env-file <(node -e "process.stdout.write('FIREBASE_SERVICE_ACCOUNT_JSON='+JSON.stringify(require('./sayitwell-firebase-adminsdk.json')))")
# or: npm run fcm:set-secret
npx supabase functions deploy send-practice-reminders --no-verify-jwt
# Invoke with the service role key, e.g. from a cron every minute:
curl -X POST "$SUPABASE_URL/functions/v1/send-practice-reminders" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json"
```

## 4. Stripe

Use **test mode** on the development Stripe account and **live mode** on the production account. Each Supabase project stores only its own secrets.

### Stripe Dashboard (repeat per environment)

1. Create products/prices:
   - Yearly £69.99 (with optional 3-day trial on Checkout)
   - Monthly £7.99
2. Copy Price IDs (`price_...`).

### Edge Function secrets

```bash
npx supabase secrets set STRIPE_SECRET_KEY=sk_test_or_live_...
npx supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
npx supabase secrets set STRIPE_PRICE_YEARLY=price_...
npx supabase secrets set STRIPE_PRICE_MONTHLY=price_...
npx supabase secrets set ALLOWED_APP_SCHEMES=saydot,saydotdev,exp,exps
```

`ALLOWED_APP_SCHEMES` is not a secret. The default already allows both app schemes plus Expo Go. Checkout and portal redirects must come back through this project's `functions/v1/stripe-return` bridge, and the `to` parameter must be one of the app paths above.

### Deploy functions

Redeploy after changing redirect validation:

```bash
npx supabase functions deploy create-checkout-session
npx supabase functions deploy create-portal-session
npx supabase functions deploy stripe-return --no-verify-jwt
npx supabase functions deploy stripe-webhook --no-verify-jwt
```

### Webhook endpoint

Stripe → Developers → Webhooks → endpoint (test endpoint on the development account, live endpoint on the production account):

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/stripe-webhook
```

Events:

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`
- `charge.refunded`

### EAS

Create the same `EXPO_PUBLIC_DEV_*` or `EXPO_PUBLIC_PROD_*` variables in the matching EAS environment (development or production). `eas.json` forces `EXPO_PUBLIC_APP_ENV` so a production build cannot select the development flag. The preview profile uses the development environment and development flag. Do not mark `EXPO_PUBLIC_` variables as secret visibility; EAS secrets are not inlined into the app. Do not create EAS variables for `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, or the Google client secret.

## 5. Database schema (relationships)

```text
auth.users
  └── profiles (1:1)
        ├── user_goals (1:n)
        ├── practice_plans (1:1)
        ├── subscriptions (1:n)
        ├── transactions (1:n)
        ├── own_prompts (1:n)
        ├── takes (1:n)
        ├── reports (1:n)
        └── push_tokens (1:n)
```

All user tables have RLS: users only access their own rows. Subscription/transaction writes happen from the service role in webhooks.

RPCs (authenticated, security invoker):

- `user_progress_summary()` — take counts, streak dates, R.O.O.M. averages
- `purge_expired_takes()` — applies `profiles.autodel_policy` and returns storage paths to delete
- `replace_user_goals(p_goals)` — atomic goal replace for live sync

Storage:

- `avatars` (public read)
- `take-audio` (private) — take recordings upload under `{user_id}/{take_id}.*`
- `report-attachments` (private)

## 6. Screens connected

| Screen | Backend behaviour |
|--------|-------------------|
| Onboarding auth | Google/Apple OAuth → profile + plan upsert |
| Onboarding / Membership | Stripe Checkout → webhook → `subscriptions` |
| Studio / Prompts / Prepare / Record / Feedback / Compare | Takes sync to `takes` |
| Own situation | `own_prompts` |
| Progress / Profile | Reads synced takes + profile |
| Plan / Settings | Practice plan + profile settings |
| Report | `reports` |
| Membership manage | Stripe Customer Portal |
| Sign out / Delete | Sign out clears session; Delete account calls `delete-account` Edge Function (storage + `auth.admin.deleteUser`, cascading profile data) |

## 7. App deep links

The scheme is chosen by `EXPO_PUBLIC_APP_ENV` (`app.config.js`), not hardcoded in screens.

| Environment | Scheme | OAuth callback | Checkout |
|---|---|---|---|
| Development build | `saydot` | `saydot://auth/callback` | `saydot://membership/success` and `…/cancel` |
| Production build | `saydot` | `saydot://auth/callback` | `saydot://membership/success` and `…/cancel` |
| Expo Go | `exp` | `exp://<host>/--/auth/callback` | same host, `membership/success` or `cancel` |

Stripe cannot redirect straight to a custom scheme. Checkout uses `https://<project>.supabase.co/functions/v1/stripe-return?to=<deep link>`, and that page opens the app. Android intent filters and the iOS URL scheme for the active environment handle delivery when the app is open, backgrounded, or closed.

## 8. Security notes

- The app only embeds public values: Supabase URL, anon/publishable key, and Google client IDs. `app.config.js` refuses to embed `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`, or `OPENAI_API_KEY`.
- Do not put those secrets in `EXPO_PUBLIC_` variables. They stay in Supabase Edge Function secrets.
- RLS is enabled on every user table.
- Never commit `.env` or service-role keys.

## 9. Local verification checklist

- [ ] `.env` has `EXPO_PUBLIC_APP_ENV=development` and the `EXPO_PUBLIC_DEV_*` values; Expo was restarted
- [ ] `node scripts/verify-env-config.js` passes
- [ ] Migration applied on the development project
- [ ] Native Google Sign-In is used only in a binary that includes `RNGoogleSignin`; otherwise Google uses the browser flow
- [ ] Native Google Sign-In on Android opens the account picker and creates a Supabase session
- [ ] Browser Google/Apple sign-in returns to `auth/callback` with the app open, backgrounded, and closed
- [ ] Google user appears under the **development** project’s **Authentication → Users**
- [ ] Session survives app restart; Sign out then Google Sign-In again works
- [ ] Profile row created for new user
- [ ] Goals / schedule persist after reinstall (signed in)
- [ ] Take saved appears in Progress after refresh
- [ ] Own prompt persists
- [ ] Report inserts remotely
- [ ] Stripe Checkout (test mode) returns to the app and `subscriptions.status` becomes `trialing`/`active`
- [ ] The same checkout return works with the app backgrounded and with the app closed
- [ ] Restore purchases / Refresh status reflects webhook state
- [ ] A production build (`EXPO_PUBLIC_APP_ENV=production`) uses the production Supabase URL, `saydot`, and `com.sayitwell.app`, and does not contain the development keys
- [ ] Sign out clears session; protected gate returns to onboarding when needed

## 10. Remaining / out of scope for this pass

- OpenAI STT + grammar: deploy `transcribe-audio` and set `OPENAI_API_KEY` as an Edge Function secret
- OpenAI R.O.O.M. scoring still uses on-device heuristics (`feedbackService`)
- App Store IAP / RevenueCat not wired (Stripe Checkout used per product request). For iOS App Store distribution of digital subscriptions, Apple usually requires IAP — plan a RevenueCat path before store release.

Deploy `delete-account` after pulling this change:

```bash
npx supabase functions deploy delete-account
```
