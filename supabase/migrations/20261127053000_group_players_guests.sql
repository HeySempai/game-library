-- Jugadores del grupo: con cuenta (user_id) o invitados (user_id null) administrados por un usuario.
-- Las partidas quedan ligadas por player_id; al registrarse, el invitado se liga a su cuenta sin perder historial.

create table if not exists public.group_players (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null,
  owner_key text,                                   -- id en src/data/owners.js (ej. 'ernesto-aguirre')
  user_id uuid references public.profiles(id) on delete set null,     -- cuenta real, si ya existe
  managed_by uuid references public.profiles(id) on delete set null,  -- quien administra al invitado
  is_guest boolean generated always as (user_id is null) stored,
  created_at timestamptz not null default now(),
  unique (group_id, name),
  unique (group_id, user_id)
);
alter table public.group_players enable row level security;

create or replace function public.is_group_admin(gid uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid() and role = 'admin') $$;
revoke execute on function public.is_group_admin(uuid) from public, anon;
grant execute on function public.is_group_admin(uuid) to authenticated;

create policy group_players_select on public.group_players for select to authenticated
  using (group_id in (select public.my_group_ids()));
create policy group_players_insert on public.group_players for insert to authenticated
  with check (public.is_group_admin(group_id));
create policy group_players_update on public.group_players for update to authenticated
  using (public.is_group_admin(group_id)) with check (public.is_group_admin(group_id));
create policy group_players_delete on public.group_players for delete to authenticated
  using (public.is_group_admin(group_id));

-- Participantes ligados al jugador
alter table public.session_participants
  add column if not exists player_id uuid references public.group_players(id) on delete set null;
create index if not exists session_participants_player_id_idx on public.session_participants(player_id);

-- Al registrar una partida: liga por nombre; si el nombre es nuevo, crea un invitado administrado por el creador del grupo
create or replace function public.assign_session_player()
returns trigger language plpgsql security definer set search_path = public
as $$
declare gid uuid; pid uuid;
begin
  select group_id into gid from public.game_sessions where id = new.session_id;
  if gid is null then return new; end if;
  select id into pid from public.group_players where group_id = gid and lower(name) = lower(trim(new.player_name));
  if pid is null then
    insert into public.group_players (group_id, name, managed_by)
    select gid, trim(new.player_name), g.created_by from public.groups g where g.id = gid
    returning id into pid;
  end if;
  new.player_id := pid;
  return new;
end $$;
revoke execute on function public.assign_session_player() from public, anon, authenticated;
drop trigger if exists trg_assign_session_player on public.session_participants;
create trigger trg_assign_session_player before insert or update of player_name on public.session_participants
  for each row execute function public.assign_session_player();

-- El admin liga la cuenta de un amigo a su jugador invitado
create or replace function public.link_player_account(p_player_id uuid, p_user_id uuid)
returns public.group_players language plpgsql security definer set search_path = public
as $$
declare p public.group_players;
begin
  select * into p from public.group_players where id = p_player_id;
  if p.id is null or not public.is_group_admin(p.group_id) then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.group_members where group_id = p.group_id and user_id = p_user_id) then
    raise exception 'user is not a member of this group';
  end if;
  update public.group_players set user_id = p_user_id where id = p_player_id returning * into p;
  update public.group_members set display_name = p.name where group_id = p.group_id and user_id = p_user_id;
  return p;
end $$;
revoke execute on function public.link_player_account(uuid, uuid) from public, anon;
grant execute on function public.link_player_account(uuid, uuid) to authenticated;

-- Correo de invitación: al crearse la cuenta con ese correo, entra al grupo y se liga a su jugador
alter table public.group_players add column if not exists invite_email text;
create unique index if not exists group_players_invite_email_idx on public.group_players (group_id, lower(invite_email));

create or replace function public.link_invited_player()
returns trigger language plpgsql security definer set search_path = public
as $$
declare em text; p record;
begin
  select lower(email) into em from auth.users where id = new.id;
  for p in select * from public.group_players where lower(invite_email) = em and user_id is null loop
    insert into public.group_members (group_id, user_id, role, display_name)
    values (p.group_id, new.id, 'member', p.name)
    on conflict (group_id, user_id) do update set display_name = excluded.display_name;
    update public.group_players set user_id = new.id where id = p.id;
  end loop;
  return new;
end $$;
revoke execute on function public.link_invited_player() from public, anon, authenticated;
drop trigger if exists trg_link_invited_player on public.profiles;
create trigger trg_link_invited_player after insert on public.profiles
  for each row execute function public.link_invited_player();
