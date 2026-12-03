-- Device Expo push tokens (FCM-backed on Android via EAS) for practice reminders.

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null,
  platform text not null default 'unknown'
    check (platform in ('ios', 'android', 'web', 'unknown')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (token)
);

create index push_tokens_user_id_idx on public.push_tokens (user_id);

create trigger push_tokens_set_updated_at
before update on public.push_tokens
for each row execute function public.set_updated_at();

alter table public.push_tokens enable row level security;

create policy "push_tokens_select_own" on public.push_tokens
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "push_tokens_insert_own" on public.push_tokens
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "push_tokens_update_own" on public.push_tokens
  for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "push_tokens_delete_own" on public.push_tokens
  for delete to authenticated
  using ( (select auth.uid()) = user_id );

grant select, insert, update, delete on public.push_tokens to authenticated;
grant select, insert, update, delete on public.push_tokens to service_role;
