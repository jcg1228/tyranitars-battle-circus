-- Slice 7: the build phase (shared countdown, pasted Showdown exports saved for the night).
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this whole file > Run.
-- Safe to run again.
--
--   rooms.status  gains 'build' (after the draft).
--   rooms.build   {startedAt, deadline}: the shared build countdown (server clock).
--   rooms.teams   {player id: {export, savedAt}}: each player's pasted Showdown export.
-- The app checks that every Pokémon in an export is on that player's roster before saving;
-- the server checks who is saving and the size. Showdown itself checks set legality.

alter table public.rooms drop constraint if exists rooms_status_check;
alter table public.rooms add constraint rooms_status_check check (status in ('lobby', 'pool', 'rules', 'draft', 'build'));
alter table public.rooms add column if not exists build jsonb;
alter table public.rooms add column if not exists teams jsonb not null default '{}'::jsonb;

-- The host opens team building once the last pick is in.
create or replace function public.start_build(p_code text, p_actor uuid)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare rec public.rooms;
begin
  rec := public._host_room(p_code, p_actor);
  if rec.status <> 'draft' or coalesce(rec.draft->>'phase', '') <> 'done' then raise exception 'Finish the draft first.'; end if;
  update public.rooms
     set status = 'build',
         build = jsonb_build_object('startedAt', now(),
                                    'deadline', now() + make_interval(mins => (rec.settings->>'buildTimerMin')::int)),
         updated_at = now()
   where id = rec.id returning * into rec;
  return rec;
end $$;

-- A player saves (or replaces) their Showdown export for the night.
create or replace function public.save_team(p_code text, p_actor uuid, p_export text)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare rec public.rooms;
begin
  select * into rec from public.rooms where code = upper(p_code) for update;
  if rec.id is null then raise exception 'There is no room %.', upper(p_code); end if;
  if rec.status <> 'build' then raise exception 'Team building isn''t open.'; end if;
  if rec.pool is null or not (rec.pool->'order' ? p_actor::text) then raise exception 'Only players in this draft can save a team.'; end if;
  if p_export is null or length(trim(p_export)) = 0 then raise exception 'Paste your Showdown export first.'; end if;
  if length(p_export) > 20000 then raise exception 'That export is too long.'; end if;
  update public.rooms
     set teams = coalesce(teams, '{}'::jsonb) || jsonb_build_object(p_actor::text, jsonb_build_object('export', p_export, 'savedAt', now())),
         updated_at = now()
   where id = rec.id returning * into rec;
  return rec;
end $$;

-- Room status moves. Going back to the lobby (from anywhere past it) starts the night over.
create or replace function public.set_room_status(p_code text, p_actor uuid, p_status text)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare rec public.rooms;
begin
  rec := public._host_room(p_code, p_actor);
  if not (
    (p_status = 'lobby' and rec.status in ('pool', 'rules', 'draft', 'build'))
    or (p_status = 'rules' and rec.status = 'pool')
    or (p_status = 'pool' and rec.status = 'rules')
  ) then
    raise exception 'Can''t go from % to %.', rec.status, p_status;
  end if;
  update public.rooms
     set status = p_status,
         pool  = case when p_status = 'lobby' then null else pool end,
         draft = case when p_status = 'lobby' then null else draft end,
         build = case when p_status = 'lobby' then null else build end,
         teams = case when p_status = 'lobby' then '{}'::jsonb else teams end,
         updated_at = now()
   where id = rec.id returning * into rec;
  return rec;
end $$;

grant execute on function public.start_build(text, uuid) to anon, authenticated;
grant execute on function public.save_team(text, uuid, text) to anon, authenticated;
grant execute on function public.set_room_status(text, uuid, text) to anon, authenticated;
