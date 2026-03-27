-- Seed hardening: use property name as stable upsert key.
create unique index if not exists properties_name_unique
  on public.properties(name);
