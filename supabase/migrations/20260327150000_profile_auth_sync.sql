-- Central profile upsert from auth.users (used by trigger + self-heal RPC).
-- Uses a synthetic email when auth.email is empty so public.profiles.email unique holds.

create or replace function public.ensure_profile_row_for_user(user_uuid uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  u record;
  profile_email text;
begin
  select id, email, raw_user_meta_data
  into u
  from auth.users
  where id = user_uuid;

  if not found then
    return;
  end if;

  profile_email := coalesce(nullif(trim(u.email), ''), u.id::text || '@pending.fortim');

  insert into public.profiles (id, email, full_name, role)
  values (
    u.id,
    profile_email,
    coalesce(u.raw_user_meta_data->>'full_name', ''),
    'member'
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name;

  return;
end;
$$;

revoke all on function public.ensure_profile_row_for_user(uuid) from public;

-- New signups: keep trigger name stable for operators auditing auth.users.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.ensure_profile_row_for_user(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- Invited users sometimes get email/metadata filled on a later update; upsert again.
create or replace function public.handle_auth_user_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Heal missing rows (e.g. insert trigger failed) or refresh email/name when auth changes.
  if not exists (select 1 from public.profiles p where p.id = new.id) then
    perform public.ensure_profile_row_for_user(new.id);
  elsif new.email is distinct from old.email
     or new.raw_user_meta_data is distinct from old.raw_user_meta_data
  then
    perform public.ensure_profile_row_for_user(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
after update on auth.users
for each row
execute function public.handle_auth_user_updated();

-- Idempotent self-heal for the signed-in user (header + any server path after session exists).
create or replace function public.sync_my_profile_row()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  perform public.ensure_profile_row_for_user(auth.uid());
end;
$$;

revoke all on function public.sync_my_profile_row() from public;
grant execute on function public.sync_my_profile_row() to authenticated;
grant execute on function public.sync_my_profile_row() to service_role;

-- One-time backfill: auth users without a profiles row (e.g. created before trigger existed).
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  coalesce(nullif(trim(u.email), ''), u.id::text || '@pending.fortim'),
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  'member'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;
