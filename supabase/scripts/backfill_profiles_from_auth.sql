-- Optional manual re-run (e.g. after a partial deploy): insert profiles for auth users with no row.
-- Same logic as migration 20260327150000_profile_auth_sync.sql (end of file).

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
