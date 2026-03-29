# Fortim

Shared vacation-house booking for family members: sign in, browse rooms, check the calendar, and book stays. Overlaps with existing bookings or blackout dates are blocked in the database.

## Features

- Room directory and per-room booking with calendar view
- House and booking rules
- Access requests: visitors ask for an account; admins approve and send Supabase invite emails
- Invited users set a password (`/auth/set-password`); password reset uses `/auth/forgot-password` and `/auth/reset-password`
- Normal email/password login with optional “forgot password” flow
- Admin: members, rooms (including photo uploads to Supabase Storage), property config, access queue

## Stack

- **App:** Next.js (App Router), TypeScript, Tailwind, shadcn/ui, Zod  
- **Backend:** Supabase (Auth, Postgres, RLS, Storage)  
- **Tests:** Vitest, Playwright  

Supabase code lives under `supabase/` (`migrations/`, `seed.sql`, `config.toml`).

## Local development

```bash
npm install
cp .env.example .env.local
# fill .env.local (see below)
```

Link the CLI to your project (install the [Supabase CLI](https://supabase.com/docs/guides/cli) if needed), push schema + seed, promote an admin, then run the app:

```bash
supabase link --project-ref <your-project-ref>
supabase db push --include-seed
npm run dev
```

**First admin:** create a user in Supabase Auth, then in SQL:

```sql
update public.profiles set role = 'admin' where id = '<auth-user-uuid>';
```

**Tests:** `npm run test` · `npm run test:e2e`

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | Yes | Anon / publishable key (not `service_role`) |
| `SUPABASE_SERVICE_ROLE_KEY` | For invites | **Server-only** — used to call the Auth admin API when an admin approves an access request. Never prefix with `NEXT_PUBLIC_` or use in client/middleware code |
| `NEXT_PUBLIC_SITE_URL` | Optional | Base URL for invite redirects; otherwise `VERCEL_URL` or `http://localhost:3000` is used |

Restart the dev server after changing env files.

## Supabase setup

1. **Migrations** — `supabase db push` (use `--include-seed` for local/demo data). Schema includes `profiles` synced from `auth.users` (triggers + `sync_my_profile_row` RPC; see migration `20260327150000_profile_auth_sync.sql` if you need to backfill).
2. **Auth → URL configuration** — Under **Redirect URLs**, add **both** callback paths (dev + production), for example:
   - `http://localhost:3000/auth/set-password`
   - `http://localhost:3000/auth/reset-password`
   - `https://<your-domain>/auth/set-password`
   - `https://<your-domain>/auth/reset-password`  
   Invites use `redirectTo` → `/auth/set-password`; `resetPasswordForEmail` uses `/auth/reset-password`. Set **Site URL** to the deployed app when live.
3. **Invite emails** — The invite must send users through Supabase’s confirmation flow so they land on `/auth/set-password` with a valid session (PKCE `?code=` or hash tokens). If the template drops or rewrites the confirmation link, password setup will fail.
4. **Password reset emails** — Must redirect to `/auth/reset-password` (same PKCE/hash handling as set-password). The app calls `resetPasswordForEmail` with `redirectTo: ${siteUrl}/auth/reset-password`.
5. **Email delivery** — Configure SMTP or Supabase’s mail so invite and reset messages are received.

**Storage:** Room images use a public bucket (`room-images`); uploads are admin-only in RLS. App limit: 2MB, JPEG / PNG / WebP / GIF.

## Access request / invite flow

1. User submits **Request access** (`/request-access`).
2. Admin reviews **Access** (`/admin/access`) and **Approve** (sends invite) or **Reject**.
3. Approve uses the service-role client only on the server to call `inviteUserByEmail` with a redirect to **`/auth/set-password`**.
4. User opens the email link, sets a password, then signs in via **`/login`** like everyone else.

Duplicate emails in Auth are handled with a clear error from the app.

## Deployment

- Set the same env vars on the host (e.g. Vercel). Keep **`SUPABASE_SERVICE_ROLE_KEY`** on the server only.
- Run pending migrations against the production database (CLI, CI, or Supabase dashboard).
- Add production **`https://<your-domain>/auth/set-password`** and **`https://<your-domain>/auth/reset-password`** to Supabase **Redirect URLs** and align **Site URL**.

## Troubleshooting

- **Empty app / missing tables** — Run `supabase db push --include-seed`.
- **Login fails for everyone** — `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` must be the anon key, not `service_role` (the app rejects the wrong key at startup).
- **Approve / invite errors** — Service role key set? Redirect URLs include `/auth/set-password`? User already in Auth may need a dashboard reset or a different email.
- **Auth user without `profiles` row** — Apply profile-sync migrations or run `supabase/scripts/backfill_profiles_from_auth.sql`; a signed-in user can also heal via `sync_my_profile_row` on the next request.
- **Room photo upload fails** — User must be **admin** in `public.profiles`; check file size and type.
