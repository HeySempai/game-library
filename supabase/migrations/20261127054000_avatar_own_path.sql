-- Avatares: cada usuario solo escribe en avatars/users/<su uid>.*; portadas siguen para cualquier usuario con sesión
drop policy if exists "Auth insert covers/avatars" on storage.objects;
drop policy if exists "Auth update covers/avatars" on storage.objects;
drop policy if exists "Auth delete avatars" on storage.objects;
create policy "Auth insert covers" on storage.objects for insert to authenticated with check (bucket_id = 'covers');
create policy "Auth update covers" on storage.objects for update to authenticated using (bucket_id = 'covers') with check (bucket_id = 'covers');
create policy "Own avatar insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and name like 'users/' || auth.uid()::text || '.%');
create policy "Own avatar update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and name like 'users/' || auth.uid()::text || '.%')
  with check (bucket_id = 'avatars' and name like 'users/' || auth.uid()::text || '.%');
create policy "Own avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and name like 'users/' || auth.uid()::text || '.%');
