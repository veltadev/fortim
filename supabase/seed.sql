-- Idempotent seed for one-property MVP with room-level booking.
-- No fixed UUID assumptions in app logic; IDs are resolved from DB state.

with upsert_property as (
  insert into public.properties (name, timezone)
  values ('Fortim', 'America/Argentina/Buenos_Aires')
  on conflict (name) do update
    set timezone = excluded.timezone
  returning id
),
property_row as (
  select id from upsert_property
  union all
  select p.id from public.properties p where p.name = 'Fortim'
  limit 1
)
insert into public.rooms (property_id, name, slug, sleeps, is_active, description)
select property_row.id, room_name, room_slug, room_sleeps, true, room_desc
from property_row
cross join (
  values
    ('Blue Room', 'blue-room', 2, 'Quiet corner room with morning light.'),
    ('Garden Suite', 'garden-suite', 4, 'Spacious suite near the garden.'),
    ('Loft Room', 'loft-room', 3, 'Open loft-style bedroom upstairs.')
) as rooms(room_name, room_slug, room_sleeps, room_desc)
on conflict (slug) do update
set property_id = excluded.property_id,
    name = excluded.name,
    sleeps = excluded.sleeps,
    is_active = excluded.is_active,
    description = excluded.description;

insert into public.booking_rules (property_id, min_nights, max_nights, turnover_days)
select p.id, 2, 14, 0
from public.properties p
where p.name = 'Fortim'
on conflict (property_id) do update
set min_nights = excluded.min_nights,
    max_nights = excluded.max_nights,
    turnover_days = excluded.turnover_days,
    updated_at = now();

insert into public.house_rules (property_id, content)
select p.id, 'Welcome to Fortim.\n\nPlease coordinate room stays through the app calendar.'
from public.properties p
where p.name = 'Fortim'
on conflict (property_id) do update
set content = excluded.content,
    updated_at = now();

-- First admin setup (manual):
-- 1) Create user in Supabase Auth dashboard.
-- 2) Find user UUID and run:
-- update public.profiles set role = 'admin' where id = '<auth-user-uuid>';
