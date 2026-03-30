-- Prevent destructive profile full_name sync when auth metadata is blank.
-- Keep syncing email, and only replace full_name when auth provides a non-blank value.

create or replace function public.ensure_profile_row_for_user(user_uuid uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  u record;
  profile_email text;
  auth_full_name text;
begin
  select id, email, raw_user_meta_data
  into u
  from auth.users
  where id = user_uuid;

  if not found then
    return;
  end if;

  profile_email := coalesce(nullif(trim(u.email), ''), u.id::text || '@pending.fortim');
  auth_full_name := nullif(trim(coalesce(u.raw_user_meta_data->>'full_name', '')), '');

  insert into public.profiles (id, email, full_name, role)
  values (
    u.id,
    profile_email,
    auth_full_name,
    'member'
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(auth_full_name, public.profiles.full_name);

  return;
end;
$$;
