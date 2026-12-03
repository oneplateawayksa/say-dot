-- End-to-end persistence helpers:
-- 1) Server-side progress summary (accurate counts beyond client take window)
-- 2) Auto-delete purge that returns storage paths for client cleanup
-- 3) Report-attachment UPDATE policy (needed for storage upserts)

-- ---------------------------------------------------------------------------
-- Progress summary for the signed-in user
-- ---------------------------------------------------------------------------
create or replace function public.user_progress_summary()
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
  take_count integer;
  avg_duration numeric;
  recorded_dates date[];
  recent jsonb;
  first_scores jsonb;
  room jsonb;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select count(*)::integer,
         coalesce(avg(duration_secs), 0),
         coalesce(
           array_agg(distinct recorded_on order by recorded_on desc),
           '{}'::date[]
         )
    into take_count, avg_duration, recorded_dates
  from public.takes
  where user_id = uid;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'scores', scores,
        'recorded_at', recorded_at,
        'duration_secs', duration_secs
      )
      order by recorded_at desc
    ),
    '[]'::jsonb
  )
    into recent
  from (
    select scores, recorded_at, duration_secs
    from public.takes
    where user_id = uid
    order by recorded_at desc
    limit 10
  ) r;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'scores', scores,
        'recorded_at', recorded_at
      )
      order by recorded_at asc
    ),
    '[]'::jsonb
  )
    into first_scores
  from (
    select scores, recorded_at
    from public.takes
    where user_id = uid
    order by recorded_at asc
    limit 5
  ) f;

  select coalesce(
    jsonb_build_object(
      'reason', round(avg((scores ->> 'reason')::numeric), 1),
      'organise', round(avg((scores ->> 'organise')::numeric), 1),
      'own', round(avg((scores ->> 'own')::numeric), 1),
      'move', round(avg((scores ->> 'move')::numeric), 1)
    ),
    jsonb_build_object('reason', 0, 'organise', 0, 'own', 0, 'move', 0)
  )
    into room
  from (
    select scores
    from public.takes
    where user_id = uid
    order by recorded_at desc
    limit 10
  ) s;

  return jsonb_build_object(
    'take_count', take_count,
    'avg_duration_secs', round(avg_duration)::integer,
    'recorded_dates', to_jsonb(recorded_dates),
    'recent_takes', recent,
    'first_takes', first_scores,
    'room_averages', room
  );
end;
$$;

revoke all on function public.user_progress_summary() from public;
grant execute on function public.user_progress_summary() to authenticated;

-- ---------------------------------------------------------------------------
-- Purge takes past the user's auto-delete retention window
-- ---------------------------------------------------------------------------
create or replace function public.purge_expired_takes()
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
  policy text;
  cutoff timestamptz;
  deleted_paths text[];
  deleted_count integer := 0;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select autodel_policy into policy
  from public.profiles
  where id = uid;

  if policy is null or policy = 'Keep' then
    return jsonb_build_object('deleted', 0, 'paths', '[]'::jsonb);
  end if;

  if policy = 'After 30 days' then
    cutoff := now() - interval '30 days';
  elsif policy = 'After 90 days' then
    cutoff := now() - interval '90 days';
  else
    return jsonb_build_object('deleted', 0, 'paths', '[]'::jsonb);
  end if;

  select coalesce(
    array_agg(audio_path) filter (where audio_path is not null and audio_path <> ''),
    '{}'::text[]
  )
    into deleted_paths
  from public.takes
  where user_id = uid
    and recorded_at < cutoff;

  delete from public.takes
  where user_id = uid
    and recorded_at < cutoff;

  get diagnostics deleted_count = row_count;

  return jsonb_build_object(
    'deleted', deleted_count,
    'paths', to_jsonb(deleted_paths)
  );
end;
$$;

revoke all on function public.purge_expired_takes() from public;
grant execute on function public.purge_expired_takes() to authenticated;

-- ---------------------------------------------------------------------------
-- Replace goals in one round-trip (avoids mid-sync empty state)
-- ---------------------------------------------------------------------------
create or replace function public.replace_user_goals(p_goals text[])
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
  allowed text[] := array[
    'Job interviews',
    'Leading meetings',
    'Pitching ideas',
    'Everyday conversation',
    'Difficult conversations',
    'Networking',
    'Speaking with confidence'
  ];
  g text;
  i integer := 0;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_goals is null then
    p_goals := '{}';
  end if;

  foreach g in array p_goals loop
    if not (g = any (allowed)) then
      raise exception 'Invalid goal: %', g;
    end if;
  end loop;

  delete from public.user_goals where user_id = uid;

  foreach g in array p_goals loop
    insert into public.user_goals (user_id, goal_name, sort_order)
    values (uid, g, i);
    i := i + 1;
  end loop;
end;
$$;

revoke all on function public.replace_user_goals(text[]) from public;
grant execute on function public.replace_user_goals(text[]) to authenticated;

-- Storage upsert for report attachments needs UPDATE
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'report_attachments_update_own'
  ) then
    create policy "report_attachments_update_own"
    on storage.objects for update to authenticated
    using (
      bucket_id = 'report-attachments'
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
    with check (
      bucket_id = 'report-attachments'
      and (storage.foldername(name))[1] = (select auth.uid())::text
    );
  end if;
end $$;
