-- Room detail fields + Supabase Storage for room photos.

alter table public.rooms
  add column if not exists description text,
  add column if not exists photo_url text;

-- Public bucket so room cards can use stable public URLs (read-only for guests via URL).
insert into storage.buckets (id, name, public)
values ('room-images', 'room-images', true)
on conflict (id) do update
set public = excluded.public;

-- Storage policies (RLS is enabled on storage.objects by default in Supabase).

drop policy if exists "room_images_public_read" on storage.objects;
create policy "room_images_public_read"
on storage.objects for select
to public
using (bucket_id = 'room-images');

drop policy if exists "room_images_admin_insert" on storage.objects;
create policy "room_images_admin_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'room-images'
  and public.is_admin(auth.uid())
);

drop policy if exists "room_images_admin_update" on storage.objects;
create policy "room_images_admin_update"
on storage.objects for update
to authenticated
using (bucket_id = 'room-images' and public.is_admin(auth.uid()))
with check (bucket_id = 'room-images' and public.is_admin(auth.uid()));

drop policy if exists "room_images_admin_delete" on storage.objects;
create policy "room_images_admin_delete"
on storage.objects for delete
to authenticated
using (bucket_id = 'room-images' and public.is_admin(auth.uid()));
