# Say Dot — Supabase Backend Guide

## Overview

The Expo app talks to Supabase for:

- Authentication (Google / Apple OAuth, email magic link)
- Profiles, goals, practice plans, takes, own prompts, reports
- Stripe Checkout subscriptions via Edge Functions + webhooks
- Storage buckets for avatars, take audio, report attachments

Catalog prompts (`src/content/prompts.ts`) stay in the app as static content.

## 1. Create & link a Supabase project

1. Create a project at [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Copy **Project URL** and **anon/publishable key** from **Project Settings → API**.
3. Create `.env` from `.env.example`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

4. Link and push migrations:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Or paste `supabase/migrations/20260331120000_init.sql` into the SQL Editor and run it.

## 2. Google OAuth

### Google Cloud Console

1. Create an OAuth **Web** client.
2. Authorized redirect URI (required):

```text
https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
```

3. Copy Client ID + Client Secret into Supabase **Authentication → Providers → Google**.

### Supabase redirect allow-list

**Authentication → URL Configuration → Redirect URLs** add:

```text
saydot://auth/callback
saydot://membership/success
saydot://membership/cancel
saydot://membership
exp://**
```

Site URL can stay `saydot://` for native, or your marketing site for web.

### Apple (optional)

Enable Apple provider in Supabase with your Services ID / key. The app uses the same OAuth browser flow as Google (`signInWithOAuth`).

## 3. Stripe

### Stripe Dashboard

1. Create products/prices:
   - Yearly £69.99 (with optional 3-day trial on Checkout)
   - Monthly £7.99
2. Copy Price IDs (`price_...`).

### Edge Function secrets

```bash
npx supabase secrets set STRIPE_SECRET_KEY=sk_test_...
npx supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
npx supabase secrets set STRIPE_PRICE_YEARLY=price_...
npx supabase secrets set STRIPE_PRICE_MONTHLY=price_...
```

### Deploy functions

```bash
npx supabase functions deploy create-checkout-session
npx supabase functions deploy create-portal-session
npx supabase functions deploy stripe-webhook --no-verify-jwt
```

### Webhook endpoint

Stripe → Developers → Webhooks → endpoint:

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

## 4. Database schema (relationships)

```text
auth.users
  └── profiles (1:1)
        ├── user_goals (1:n)
        ├── practice_plans (1:1)
        ├── subscriptions (1:n)
        ├── transactions (1:n)
        ├── own_prompts (1:n)
        ├── takes (1:n)
        └── reports (1:n)
```

All user tables have RLS: users only access their own rows. Subscription/transaction writes happen from the service role in webhooks.

Storage:

- `avatars` (public read)
- `take-audio` (private)
- `report-attachments` (private)

## 5. Screens connected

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
| Sign out / Delete | Auth sign-out; deletes user rows |

## 6. App deep links

Scheme: `saydot` (`app.json`)

- `saydot://auth/callback` — OAuth return
- `saydot://membership/success` — Checkout success
- `saydot://membership/cancel` — Checkout cancel

## 7. Security notes

- Only `EXPO_PUBLIC_SUPABASE_*` keys ship in the app.
- Stripe secret + webhook secret live only in Edge Function secrets.
- RLS is enabled on every user table.
- Never commit `.env` or service-role keys.

## 8. Local verification checklist

- [ ] `.env` loaded; Expo restarted
- [ ] Migration applied
- [ ] Google sign-in returns to app with session
- [ ] Profile row created for new user
- [ ] Goals / schedule persist after reinstall (signed in)
- [ ] Take saved appears in Progress after refresh
- [ ] Own prompt persists
- [ ] Report inserts remotely
- [ ] Stripe Checkout completes; `subscriptions.status` becomes `trialing`/`active`
- [ ] Restore purchases / Refresh status reflects webhook state
- [ ] Sign out clears session; protected gate returns to onboarding when needed

## 9. Remaining / out of scope for this pass

- Deepgram STT + OpenAI scoring still use on-device heuristics (`feedbackService`)
- Full auth.users hard-delete requires a privileged admin Edge Function
- App Store IAP / RevenueCat not wired (Stripe Checkout used per product request). For iOS App Store distribution of digital subscriptions, Apple usually requires IAP — plan a RevenueCat path before store release.
