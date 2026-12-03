-- Say Dot / Say It Well — initial schema, RLS, storage, and auth trigger

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.current_user_id()
returns uuid
language sql
stable
as $$
  select auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  timezone text not null default 'UTC',
  appearance text not null default 'Light'
    check (appearance in ('Light', 'Dark', 'System')),
  voice text not null default 'System'
    check (voice in ('System', 'Off')),
  commit_mins smallint not null default 5
    check (commit_mins in (5, 10, 15)),
  autodel_policy text not null default 'Keep'
    check (autodel_policy in ('Keep', 'After 30 days', 'After 90 days')),
  signin_provider text
    check (signin_provider is null or signin_provider in ('Apple', 'Google', 'Email')),
  onboarded boolean not null default false,
  tips_dismissed boolean not null default false,
  shuffle integer not null default 0,
  stripe_customer_id text unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Goals (multi-select)
-- ---------------------------------------------------------------------------
create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_name text not null
    check (goal_name in (
      'Job interviews',
      'Leading meetings',
      'Pitching ideas',
      'Everyday conversation',
      'Difficult conversations',
      'Networking',
      'Speaking with confidence'
    )),
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, goal_name)
);

create index user_goals_user_id_idx on public.user_goals (user_id);

-- ---------------------------------------------------------------------------
-- Practice plan
-- ---------------------------------------------------------------------------
create table public.practice_plans (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  days text[] not null default array['Mon','Wed','Fri']::text[],
  reminder_time text not null default '08:30',
  session_len_mins smallint not null default 5
    check (session_len_mins in (5, 10, 15)),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint practice_plans_days_valid check (
    days <@ array['Mon','Tue','Wed','Thu','Fri','Sat','Sun']::text[]
  )
);

create trigger practice_plans_set_updated_at
before update on public.practice_plans
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Subscriptions + payment transactions (Stripe)
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan text not null check (plan in ('year', 'month')),
  status text not null default 'inactive'
    check (status in (
      'trialing',
      'active',
      'past_due',
      'canceled',
      'incomplete',
      'incomplete_expired',
      'unpaid',
      'paused',
      'inactive'
    )),
  provider text not null default 'stripe' check (provider in ('stripe', 'manual')),
  stripe_subscription_id text unique,
  stripe_price_id text,
  trial_ends_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index subscriptions_one_active_per_user
  on public.subscriptions (user_id)
  where status in ('trialing', 'active', 'past_due');

create index subscriptions_user_id_idx on public.subscriptions (user_id);

create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  stripe_payment_intent_id text,
  stripe_invoice_id text,
  stripe_checkout_session_id text unique,
  amount_cents integer,
  currency text default 'gbp',
  status text not null default 'pending'
    check (status in ('pending', 'succeeded', 'failed', 'refunded', 'canceled')),
  description text,
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index transactions_user_id_idx on public.transactions (user_id, created_at desc);

create trigger transactions_set_updated_at
before update on public.transactions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- User-authored prompts
-- ---------------------------------------------------------------------------
create table public.own_prompts (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  question text not null,
  category text not null default 'Everyday'
    check (category in (
      'Interviews', 'Meetings', 'Pitching', 'Everyday',
      'Difficult', 'Networking', 'Confidence'
    )),
  difficulty smallint not null default 3 check (difficulty between 1 and 5),
  seconds integer not null default 60 check (seconds > 0),
  opener text not null default '',
  hints text[] not null default array['', '', '', '']::text[],
  model_answer text not null default '',
  audience text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint own_prompts_hints_len check (cardinality(hints) = 4)
);

create index own_prompts_user_id_idx on public.own_prompts (user_id, created_at desc);

create trigger own_prompts_set_updated_at
before update on public.own_prompts
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Practice takes
-- ---------------------------------------------------------------------------
create table public.takes (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  prompt_id text not null,
  is_own_prompt boolean not null default false,
  take_number smallint not null default 1 check (take_number between 1 and 20),
  recorded_on date not null default (timezone('utc', now()))::date,
  recorded_at timestamptz not null default timezone('utc', now()),
  duration_secs integer not null default 0 check (duration_secs >= 0),
  transcript text not null default '',
  audio_path text,
  scores jsonb not null default '{}'::jsonb,
  segs jsonb not null default '[]'::jsonb,
  reasons jsonb not null default '{}'::jsonb,
  tip text not null default '',
  weak_step text
    check (weak_step is null or weak_step in ('reason', 'organise', 'own', 'move')),
  headline text not null default '',
  delivery jsonb not null default '{}'::jsonb,
  notes text[] not null default array['', '', '', '']::text[],
  baseline boolean not null default false,
  sample boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint takes_notes_len check (cardinality(notes) = 4)
);

create index takes_user_recorded_idx on public.takes (user_id, recorded_at desc);
create index takes_user_prompt_idx on public.takes (user_id, prompt_id, take_number);
create index takes_scores_gin on public.takes using gin (scores);

create trigger takes_set_updated_at
before update on public.takes
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Feedback / bug reports
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  report_type text not null check (report_type in ('Feedback', 'Report a bug')),
  message text not null check (char_length(trim(message)) >= 1),
  attachment_path text,
  created_at timestamptz not null default timezone('utc', now())
);

create index reports_user_id_idx on public.reports (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Membership helper (used by client + RLS)
-- ---------------------------------------------------------------------------
create or replace function public.has_active_membership(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = uid
      and s.status in ('trialing', 'active')
      and (s.current_period_end is null or s.current_period_end > timezone('utc', now()))
  );
$$;

revoke all on function public.has_active_membership(uuid) from public;
grant execute on function public.has_active_membership(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Auth → profile bootstrap
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display text;
begin
  display := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(coalesce(new.email, ''), '@', 1),
    ''
  );

  insert into public.profiles (id, display_name, avatar_url, signin_provider)
  values (
    new.id,
    display,
    new.raw_user_meta_data->>'avatar_url',
    case
      when new.raw_app_meta_data->>'provider' = 'google' then 'Google'
      when new.raw_app_meta_data->>'provider' = 'apple' then 'Apple'
      when new.raw_app_meta_data->>'provider' = 'email' then 'Email'
      else null
    end
  )
  on conflict (id) do nothing;

  insert into public.practice_plans (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_goals enable row level security;
alter table public.practice_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.transactions enable row level security;
alter table public.own_prompts enable row level security;
alter table public.takes enable row level security;
alter table public.reports enable row level security;

-- Profiles
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Goals
create policy "goals_select_own" on public.user_goals
  for select to authenticated using (user_id = auth.uid());
create policy "goals_insert_own" on public.user_goals
  for insert to authenticated with check (user_id = auth.uid());
create policy "goals_update_own" on public.user_goals
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "goals_delete_own" on public.user_goals
  for delete to authenticated using (user_id = auth.uid());

-- Practice plans
create policy "plans_select_own" on public.practice_plans
  for select to authenticated using (user_id = auth.uid());
create policy "plans_insert_own" on public.practice_plans
  for insert to authenticated with check (user_id = auth.uid());
create policy "plans_update_own" on public.practice_plans
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Subscriptions (read-only for users; writes via service role / webhooks)
create policy "subscriptions_select_own" on public.subscriptions
  for select to authenticated using (user_id = auth.uid());

-- Transactions (read-only for users)
create policy "transactions_select_own" on public.transactions
  for select to authenticated using (user_id = auth.uid());

-- Own prompts
create policy "own_prompts_select_own" on public.own_prompts
  for select to authenticated using (user_id = auth.uid());
create policy "own_prompts_insert_own" on public.own_prompts
  for insert to authenticated with check (user_id = auth.uid());
create policy "own_prompts_update_own" on public.own_prompts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own_prompts_delete_own" on public.own_prompts
  for delete to authenticated using (user_id = auth.uid());

-- Takes
create policy "takes_select_own" on public.takes
  for select to authenticated using (user_id = auth.uid());
create policy "takes_insert_own" on public.takes
  for insert to authenticated with check (user_id = auth.uid());
create policy "takes_update_own" on public.takes
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "takes_delete_own" on public.takes
  for delete to authenticated using (user_id = auth.uid());

-- Reports
create policy "reports_select_own" on public.reports
  for select to authenticated using (user_id = auth.uid());
create policy "reports_insert_own" on public.reports
  for insert to authenticated with check (user_id = auth.uid());
create policy "reports_delete_own" on public.reports
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'take-audio',
    'take-audio',
    false,
    26214400,
    array['audio/mpeg', 'audio/mp4', 'audio/m4a', 'audio/wav', 'audio/x-wav', 'audio/webm']
  ),
  (
    'report-attachments',
    'report-attachments',
    false,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain']
  )
on conflict (id) do nothing;

-- Avatars: public read, own write under user folder
create policy "avatars_public_read"
on storage.objects for select
using (bucket_id = 'avatars');

create policy "avatars_insert_own"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "avatars_update_own"
on storage.objects for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "avatars_delete_own"
on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Take audio: private, own folder only
create policy "take_audio_select_own"
on storage.objects for select to authenticated
using (
  bucket_id = 'take-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "take_audio_insert_own"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'take-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "take_audio_update_own"
on storage.objects for update to authenticated
using (
  bucket_id = 'take-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'take-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "take_audio_delete_own"
on storage.objects for delete to authenticated
using (
  bucket_id = 'take-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Report attachments
create policy "report_attachments_select_own"
on storage.objects for select to authenticated
using (
  bucket_id = 'report-attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "report_attachments_insert_own"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'report-attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "report_attachments_delete_own"
on storage.objects for delete to authenticated
using (
  bucket_id = 'report-attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Grants
-- service_role must be granted explicitly when Data API auto-expose is off;
-- edge functions (stripe-webhook, etc.) use the service role key.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to authenticated, service_role;
