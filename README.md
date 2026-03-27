# Fortim

Fortim is a shared family vacation house booking app. Family members can sign in, view room availability, and book stays. Bookings are blocked if dates overlap existing bookings or blackout dates.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Auth + Postgres + RLS)
- Zod validation
- Vitest + Playwright

## Supabase folder structure

- `supabase/migrations/` database schema and incremental changes
- `supabase/seed.sql` idempotent seed data
- `supabase/config.toml` Supabase CLI project config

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

7. Push schema migrations from repo to Supabase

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

## Data model notes

- One property (`Fortim`) for MVP.
- Multiple independently bookable rooms (`rooms` table).
- Booking overlap is enforced at DB level per room using exclusion constraints.
- `blackout_dates` are property-level and block all rooms.
- Profile row auto-creation is handled by trigger on `auth.users`.

## Testing

```bash
npm run test
npm run test:e2e
```

## Troubleshooting

- **Missing env vars**
  - Ensure `.env.local` exists and includes `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`.
  - Restart `npm run dev` after editing env vars.



## Manual one-time steps

- Link repo to project once: `supabase link --project-ref <ref>`
- Create first admin user and set role in `public.profiles`
