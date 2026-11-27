-- Endurece RLS para el modelo multi-grupo (auth + groups).
-- 1) Helper sin recursión  2) group_members / groups correctos  3) RPC para unirse con código
-- 4) Datos con group_id solo visibles/editables por miembros  5) Storage y catálogo sin escritura anónima

-- 1. Helper: grupos del usuario actual (SECURITY DEFINER evita la recursión en group_members)
create or replace function public.my_group_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$ select group_id from public.group_members where user_id = auth.uid() $$;
revoke execute on function public.my_group_ids() from public, anon;
grant execute on function public.my_group_ids() to authenticated;

-- 2. group_members
drop policy if exists gm_select_own_group on public.group_members;
drop policy if exists gm_insert_self on public.group_members;
drop policy if exists gm_delete_self on public.group_members;
create policy gm_select_own_group on public.group_members for select to authenticated
  using (group_id in (select public.my_group_ids()));
-- Solo el creador del grupo puede insertarse directamente (como admin al crear el grupo).
-- Los demás entran con join_group_by_code().
create policy gm_insert_creator on public.group_members for insert to authenticated
  with check (user_id = auth.uid()
    and exists (select 1 from public.groups g where g.id = group_id and g.created_by = auth.uid()));
create policy gm_delete_self on public.group_members for delete to authenticated
  using (user_id = auth.uid());

-- Permite embeber profiles(display_name, avatar_url) desde group_members
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'group_members_user_profile_fkey') then
    alter table public.group_members
      add constraint group_members_user_profile_fkey foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;
end $$;

-- groups: el creador lo puede leer justo después de crearlo
drop policy if exists groups_select_member on public.groups;
drop policy if exists groups_insert_auth on public.groups;
drop policy if exists groups_update_admin on public.groups;
create policy groups_select_member on public.groups for select to authenticated
  using (id in (select public.my_group_ids()) or created_by = auth.uid());
create policy groups_insert_auth on public.groups for insert to authenticated
  with check (auth.uid() = created_by);
create policy groups_update_admin on public.groups for update to authenticated
  using (id in (select group_id from public.group_members where user_id = auth.uid() and role = 'admin'));

-- 3. Unirse a un grupo con código de invitación
create or replace function public.join_group_by_code(code text)
returns public.groups
language plpgsql security definer set search_path = public
as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into g from public.groups where invite_code = upper(trim(code)) or invite_code = lower(trim(code)) limit 1;
  if g.id is null then raise exception 'invalid invite code'; end if;
  insert into public.group_members (group_id, user_id, role)
  values (g.id, auth.uid(), 'member')
  on conflict (group_id, user_id) do nothing;
  return g;
end $$;
revoke execute on function public.join_group_by_code(text) from public, anon;
grant execute on function public.join_group_by_code(text) to authenticated;

-- 4. Tablas con group_id: quitar políticas abiertas y dejar solo acceso por grupo
do $$
declare t text; p record;
begin
  foreach t in array array['game_config','game_sessions','victories','game_faq','owner_config'] loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('create policy %I on public.%I for select to authenticated using (group_id in (select public.my_group_ids()))', t || '_select_group', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (group_id in (select public.my_group_ids()))', t || '_insert_group', t);
    execute format('create policy %I on public.%I for update to authenticated using (group_id in (select public.my_group_ids())) with check (group_id in (select public.my_group_ids()))', t || '_update_group', t);
    execute format('create policy %I on public.%I for delete to authenticated using (group_id in (select public.my_group_ids()))', t || '_delete_group', t);
  end loop;
end $$;

-- session_participants: acceso a través de su partida
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'session_participants' loop
    execute format('drop policy %I on public.session_participants', p.policyname);
  end loop;
end $$;
create policy session_participants_group on public.session_participants for all to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.group_id in (select public.my_group_ids())))
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.group_id in (select public.my_group_ids())));

-- 5. Catálogo de reglas: lectura pública, escritura solo service role
drop policy if exists "Public insert access" on public.game_rules_text;
drop policy if exists "Public delete access" on public.game_rules_text;

-- Storage: lectura pública, escritura solo usuarios con sesión
drop policy if exists "Allow public insert covers" on storage.objects;
drop policy if exists "Allow public update covers" on storage.objects;
drop policy if exists "Allow public upload covers" on storage.objects;
drop policy if exists "Allow public upload to avatars" on storage.objects;
drop policy if exists "Allow public update avatars" on storage.objects;
drop policy if exists "Allow public delete avatars" on storage.objects;
create policy "Auth insert covers/avatars" on storage.objects for insert to authenticated
  with check (bucket_id in ('covers','avatars'));
create policy "Auth update covers/avatars" on storage.objects for update to authenticated
  using (bucket_id in ('covers','avatars')) with check (bucket_id in ('covers','avatars'));
create policy "Auth delete avatars" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars');

-- Trigger de alta de usuario: no debe ser invocable por la API
revoke execute on function public.handle_new_user() from public, anon, authenticated;
