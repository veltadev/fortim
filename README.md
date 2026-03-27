# Fortim

Fortim is a shared family vacation house booking app. Family members can sign in, browse rooms, view the calendar, and book stays. Bookings are blocked if dates overlap existing bookings or blackout dates.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Auth + Postgres + RLS + Storage)
- Zod validation
- Vitest + Playwright

## Supabase folder structure

- `supabase/migrations/` — database schema and incremental changes
- `supabase/seed.sql` — idempotent seed data
- `supabase/config.toml` — Supabase CLI project config

## Exact setup path (new developer)

1. Install dependencies

```bash
npm install
```

2. Install Supabase CLI (if missing)

```bash
brew install supabase/tap/supabase
```

3. Create a Supabase project in the dashboard.

4. Initialize local env file

```bash
cp .env.example .env.local
```

5. Fill `.env.local` with your project values:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`

6. Link this repo to your Supabase project

```bash
supabase link --project-ref <your-project-ref>
```

7. Push migrations **and** seed data to your remote Supabase database (one step)

```bash
supabase db push --include-seed
```

8. Create first admin

- Create a user in Supabase Auth.
- Promote the user:

```sql
update public.profiles
set role = 'admin'
where id = '<auth-user-uuid>';
```

9. Run the app

```bash
npm run dev
```

## App routes (high level)

- `/rooms` — guest-facing room directory (active rooms only)
- `/admin/rooms` — admin room CRUD and photo uploads
- `/calendar`, `/bookings`, `/bookings/new`, `/admin`, `/rules` — existing flows

## Room photos (Supabase Storage)

- Migration `20260327120000_rooms_description_photo_storage.sql` creates:
  - `rooms.description`, `rooms.photo_url`
  - Public bucket `room-images` with RLS:
    - **Anyone** can read objects (public bucket + `SELECT` policy)
    - **Only admins** (`public.is_admin`) can upload, update, delete
- Upload paths: `{property_id}/{room_id}.{jpg|png|webp|gif}`
- Max size enforced in app: **2MB**. Allowed types: **JPEG, PNG, WebP, GIF**.

## Data model notes

- One property (`Fortim`) in seed for MVP.
- Multiple bookable rooms; overlap is enforced per room at the database level.
- `blackout_dates` are property-wide.
- `auth.users` → `public.profiles` is synced by trigger (`handle_new_user`).

## Testing

```bash
npm run test
npm run test:e2e
```

## Troubleshooting

- **Missing env vars**
  - Ensure `.env.local` has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`.
  - Restart `npm run dev` after changes.

- **No tables / empty app**
  - Run `supabase db push --include-seed`.

- **User in Auth but no profile**
  - Backfill:

```sql
insert into public.profiles (id, email, full_name, role)
select u.id, coalesce(u.email, ''), coalesce(u.raw_user_meta_data->>'full_name', ''), 'member'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
```

- **Invalid UUID when booking**
  - Book from `/bookings/new` or `/rooms` so `roomId` comes from the database.

- **Room photo upload fails**
  - Confirm your user is an **admin** in `public.profiles`.
  - Confirm migration `20260327120000_rooms_description_photo_storage.sql` was applied (bucket + policies).
  - Check file size (≤ 2MB) and type (JPEG / PNG / WebP / GIF).

## Manual one-time steps

- `supabase link --project-ref <ref>`
- Promote first admin in SQL (see above)
