-- Phase 1: Access requests (public submit, admin review + invite).

create table if not exists public.signup_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text,
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists signup_requests_status_created_at_idx
  on public.signup_requests (status, created_at desc);

alter table public.signup_requests enable row level security;

-- Phase 1: anyone with anon or authenticated key may submit a pending row only.
create policy "submit signup request"
on public.signup_requests for insert
to anon, authenticated
with check (
  status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
);

-- Phase 2+: only admins may read, update, or delete (members cannot see the queue).
create policy "admins read signup requests"
on public.signup_requests for select
to authenticated
using (public.is_admin(auth.uid()));

create policy "admins update signup requests"
on public.signup_requests for update
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "admins delete signup requests"
on public.signup_requests for delete
to authenticated
using (public.is_admin(auth.uid()));
