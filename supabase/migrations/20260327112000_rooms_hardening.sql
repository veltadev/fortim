-- Hardening migration for room identity and safer upserts.

-- Backfill slug for any legacy/null rows before enforcing NOT NULL.
update public.rooms
set slug = coalesce(slug, lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g')))
where slug is null;

alter table public.rooms
  alter column slug set not null;

-- Ensure room names are unique within a property.
create unique index if not exists rooms_property_name_unique
  on public.rooms(property_id, name);
