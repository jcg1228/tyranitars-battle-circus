-- Slice 5: rooms and lobby.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this whole file > Run.
-- Safe to run again: it only creates what is missing and replaces the functions.
--
-- Security model (see NOTES.md "Security / RLS tradeoff"): anyone can READ rooms. Nobody can write
-- the table directly; writes go through the functions below, which check the input and that the
-- request comes from the room's host. There are no accounts, so "host" is the profile id the
-- browser says it is: fine for a friends' app, documented as a tradeoff.

create table if not exists public.rooms (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,               -- 4 characters, e.g. K7QX
  host_id     uuid not null references public.profiles (id),
  status      text not null default 'lobby' check (status in ('lobby', 'pool', 'rules', 'draft')),
  settings    jsonb not null,                     -- see src/lib/settings.ts (RoomSettings)
  pool        jsonb,                              -- the rolled pool, set on the Pool Ready screen
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.rooms enable row level security;
drop policy if exists "rooms are readable by everyone" on public.rooms;
create policy "rooms are readable by everyone" on public.rooms for select using (true);
-- No insert/update/delete policies: direct writes are denied.

-- Live updates: every change to a room is pushed to the phones in it.
do $$ begin
  alter publication supabase_realtime add table public.rooms;
exception when duplicate_object then null;
end $$;

-- Settings must match the options the app offers (SPEC section 7 and 10).
create or replace function public._check_settings(s jsonb)
returns void language plpgsql as $$
declare pid text;
begin
  if s is null or jsonb_typeof(s) <> 'object' or length(s::text) > 2000 then raise exception 'Settings are not valid.'; end if;
  if coalesce(jsonb_typeof(s->'players'), '') <> 'array' or jsonb_array_length(s->'players') > 8 then raise exception 'Player list is not valid.'; end if;
  for pid in select jsonb_array_elements_text(s->'players') loop
    if not exists (select 1 from public.profiles where id::text = pid) then raise exception 'Unknown player in the room.'; end if;
  end loop;
  if not coalesce((s->>'picksPerPlayer')::int between 6 and 10, false) then raise exception 'Picks per player must be 6 to 10.'; end if;
  if not coalesce((s->>'anchorsPerPlayer')::int between 0 and 2, false) then raise exception 'Anchors must be 0 to 2.'; end if;
  if not coalesce((s->>'multiplier')::numeric in (1.7, 2.0, 2.2, 2.5), false) then raise exception 'Pool size is not one of the options.'; end if;
  if not coalesce((s->>'pickTimerSec')::int in (30, 45, 60), false) then raise exception 'Pick timer is not one of the options.'; end if;
  if not coalesce((s->>'buildTimerMin')::int in (3, 5, 8), false) then raise exception 'Build timer is not one of the options.'; end if;
  if not coalesce(s->>'gameMode' in ('roundRobin', 'kingOfTheHill'), false) then raise exception 'Unknown game mode.'; end if;
  if not coalesce((s->'kingOfTheHill'->>'winTarget')::int between 3 and 6, false) then raise exception 'Win target must be 3 to 6.'; end if;
  if coalesce(jsonb_typeof(s->'anchorsVisible'), '') <> 'boolean' or coalesce(jsonb_typeof(s->'banPhase'), '') <> 'boolean'
     or coalesce(jsonb_typeof(s->'cries'), '') <> 'boolean' or coalesce(jsonb_typeof(s->'roundRobin'->'double'), '') <> 'boolean'
     or coalesce(jsonb_typeof(s->'kingOfTheHill'->'mvpRests'), '') <> 'boolean' or coalesce(jsonb_typeof(s->'kingOfTheHill'->'cleanSweep'), '') <> 'boolean' then
    raise exception 'Settings are not valid.';
  end if;
end $$;

-- Finds a room and checks the caller is its host.
create or replace function public._host_room(p_code text, p_actor uuid)
returns public.rooms language plpgsql as $$
declare rec public.rooms;
begin
  select * into rec from public.rooms where code = upper(p_code) for update;
  if rec.id is null then raise exception 'There is no room %.', upper(p_code); end if;
  if rec.host_id is distinct from p_actor then raise exception 'Only the host can do that.'; end if;
  return rec;
end $$;

create or replace function public.create_room(p_host uuid, p_settings jsonb)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- no 0/O, 1/I/L
  new_code text;
  rec public.rooms;
begin
  if not exists (select 1 from public.profiles where id = p_host) then raise exception 'Pick who you are first.'; end if;
  perform public._check_settings(p_settings);
  loop
    new_code := '';
    for i in 1..4 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.rooms where code = new_code);
  end loop;
  insert into public.rooms (code, host_id, settings) values (new_code, p_host, p_settings) returning * into rec;
  return rec;
end $$;

-- Settings can only change in the lobby (a new setting would make a rolled pool wrong).
create or replace function public.update_room_settings(p_code text, p_actor uuid, p_settings jsonb)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare rec public.rooms;
begin
  rec := public._host_room(p_code, p_actor);
  if rec.status <> 'lobby' then raise exception 'Settings can only change in the lobby.'; end if;
  perform public._check_settings(p_settings);
  update public.rooms set settings = p_settings, updated_at = now() where id = rec.id returning * into rec;
  return rec;
end $$;

-- Saves a rolled pool (or a reroll) and shows everyone the Pool Ready screen.
create or replace function public.set_room_pool(p_code text, p_actor uuid, p_pool jsonb)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare rec public.rooms;
begin
  rec := public._host_room(p_code, p_actor);
  if rec.status not in ('lobby', 'pool') then raise exception 'The pool is locked once the rules are up.'; end if;
  if jsonb_array_length(rec.settings->'players') not between 2 and 4 then raise exception 'A room needs 2 to 4 players.'; end if;
  if p_pool is null or jsonb_typeof(p_pool) <> 'object' or coalesce(jsonb_typeof(p_pool->'pool'), '') <> 'array'
     or length(p_pool::text) > 200000 then
    raise exception 'Pool is not valid.';
  end if;
  update public.rooms set pool = p_pool, status = 'pool', updated_at = now() where id = rec.id returning * into rec;
  return rec;
end $$;

-- Moves the room between the lobby, the Pool Ready screen and the rules. Going back to the lobby clears the pool.
create or replace function public.set_room_status(p_code text, p_actor uuid, p_status text)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare rec public.rooms;
begin
  rec := public._host_room(p_code, p_actor);
  if not (
    (p_status = 'lobby' and rec.status in ('pool', 'rules'))
    or (p_status = 'rules' and rec.status = 'pool')
    or (p_status = 'pool' and rec.status = 'rules')
  ) then
    raise exception 'Can''t go from % to %.', rec.status, p_status;
  end if;
  update public.rooms
     set status = p_status, pool = case when p_status = 'lobby' then null else pool end, updated_at = now()
   where id = rec.id returning * into rec;
  return rec;
end $$;

revoke all on function public._check_settings(jsonb) from public, anon, authenticated;
revoke all on function public._host_room(text, uuid) from public, anon, authenticated;
grant execute on function public.create_room(uuid, jsonb) to anon, authenticated;
grant execute on function public.update_room_settings(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.set_room_pool(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.set_room_status(text, uuid, text) to anon, authenticated;
