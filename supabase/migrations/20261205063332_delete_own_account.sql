-- Allow signed-in users to permanently delete their own auth user + storage rows.
-- Cascades remove public.profiles and dependent rows (ON DELETE CASCADE).
-- Prefer Storage API cleanup when possible; this clears FK rows that block auth.users deletion.

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  -- Storage ownership blocks auth.users deletion — clear object rows first.
  -- owner is legacy; owner_id is the current ownership column (text).
  delete from storage.objects
  where owner = uid
     or owner_id = uid::text
     or name like uid::text || '/%'
     or split_part(name, '/', 1) = uid::text;

  delete from auth.users
  where id = uid;
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

comment on function public.delete_own_account() is
  'Deletes the caller''s storage object rows and auth.users row; profile data cascades.';
