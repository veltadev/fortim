-- Incremental migration: move booking model from property-level to room-level.

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  name text not null,
  slug text unique,
  sleeps int,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Keep one fallback room per property so existing bookings can be backfilled safely.
insert into public.rooms (property_id, name, slug, sleeps, is_active)
select p.id, 'Entire House', concat('room-', replace(p.id::text, '-', '')), null, true
from public.properties p
where not exists (
  select 1 from public.rooms r where r.property_id = p.id
);

alter table public.bookings
  add column if not exists room_id uuid;

update public.bookings b
set room_id = r.id
from public.rooms r
where r.property_id = b.property_id
  and b.room_id is null;

alter table public.bookings
  alter column room_id set not null;

alter table public.bookings
  drop constraint if exists bookings_room_id_fkey;

alter table public.bookings
  add constraint bookings_room_id_fkey
  foreign key (room_id) references public.rooms(id) on delete cascade;

alter table public.bookings
  drop constraint if exists no_overlapping_bookings;

alter table public.bookings
  add constraint no_overlapping_bookings
  exclude using gist (
    room_id with =,
    daterange(start_date, end_date, '[)') with &&
  );

alter table public.rooms enable row level security;

create policy "members read rooms"
on public.rooms for select
to authenticated
using (true);

create policy "admins manage rooms"
on public.rooms for all
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));
