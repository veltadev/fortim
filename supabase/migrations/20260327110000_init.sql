create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  role text not null check (role in ('admin', 'member')) default 'member',
  created_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'America/Chicago',
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  guest_count int,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date > start_date)
);

create table if not exists public.blackout_dates (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text,
  created_at timestamptz not null default now(),
  check (end_date > start_date)
);

create table if not exists public.booking_rules (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null unique references public.properties(id) on delete cascade,
  min_nights int not null default 1,
  max_nights int,
  turnover_days int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (min_nights >= 1),
  check (max_nights is null or max_nights >= min_nights),
  check (turnover_days >= 0)
);

create table if not exists public.house_rules (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null unique references public.properties(id) on delete cascade,
  content text not null,
  updated_at timestamptz not null default now()
);

alter table public.bookings
  add constraint no_overlapping_bookings
  exclude using gist (
    property_id with =,
    daterange(start_date, end_date, '[)') with &&
  );

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_bookings_updated_at
before update on public.bookings
for each row
execute procedure public.set_updated_at();

create trigger set_booking_rules_updated_at
before update on public.booking_rules
for each row
execute procedure public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'member'
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.bookings enable row level security;
alter table public.blackout_dates enable row level security;
alter table public.booking_rules enable row level security;
alter table public.house_rules enable row level security;

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.profiles p where p.id = uid and p.role = 'admin'
  );
$$;

create policy "members can read profiles"
on public.profiles for select
to authenticated
using (true);

create policy "admins can update profiles"
on public.profiles for update
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "everyone reads property config"
on public.properties for select
to authenticated
using (true);

create policy "admins manage properties"
on public.properties for all
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "members read all bookings"
on public.bookings for select
to authenticated
using (true);

create policy "members create own bookings"
on public.bookings for insert
to authenticated
with check (auth.uid() = user_id);

create policy "members cancel own future bookings"
on public.bookings for delete
to authenticated
using (auth.uid() = user_id and start_date > current_date);

create policy "admins full booking access"
on public.bookings for all
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "members read blackouts"
on public.blackout_dates for select
to authenticated
using (true);

create policy "admins manage blackouts"
on public.blackout_dates for all
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "members read booking rules"
on public.booking_rules for select
to authenticated
using (true);

create policy "admins manage booking rules"
on public.booking_rules for all
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "members read house rules"
on public.house_rules for select
to authenticated
using (true);

create policy "admins manage house rules"
on public.house_rules for all
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));
