-- Slice 6: the draft (ban phase, anchors, snake picks, timers and auto-pick).
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this whole file > Run.
-- Safe to run again: it only adds what is missing and replaces the functions.
--
-- The draft lives in rooms.draft (jsonb), written only by the functions below:
--   phase     'ban' | 'pick' | 'done'
--   turn      0-based turn within the phase (ban: one per player in draft order; pick: overall pick)
--   seq       counts every action. A phone sends the seq it saw, so a stale or doubled tap is refused:
--             no double picks, even when two phones tap at the same moment.
--   deadline  when the current turn runs out (server clock). After it, anyone's phone may ask the
--             server to auto-pick; the server checks the time itself.
--   bans      [{player, mon (null if the timer ran out), auto}]
--   anchors   {player: [mon id, ...]}, dealt from the Mid bucket after the bans
--   picks     [{player, mon, auto}] in overall pick order
-- Same security model as 002_rooms.sql: everyone can read, writes check whose turn it is by the
-- profile id the phone sends (a friends' app tradeoff, see NOTES.md).

alter table public.rooms add column if not exists draft jsonb;

-- The server's clock, so every phone counts down to the same moment.
create or replace function public.server_time()
returns timestamptz language sql stable as $$ select now() $$;

-- Whose turn it is: in draft order for bans, snaking for picks.
create or replace function public._draft_turn_player(p_pool jsonb, p_draft jsonb)
returns text language plpgsql immutable as $$
declare
  np int := jsonb_array_length(p_pool->'order');
  t int := (p_draft->>'turn')::int;
  i int;
begin
  if p_draft->>'phase' = 'ban' then return p_pool->'order'->>t; end if;
  if p_draft->>'phase' <> 'pick' then return null; end if;
  i := t % np;
  if (t / np) % 2 = 1 then i := np - 1 - i; end if;
  return p_pool->'order'->>i;
end $$;

-- Every Pokémon id that is gone: banned, anchored or picked.
create or replace function public._draft_taken(p_draft jsonb)
returns text[] language sql immutable as $$
  select coalesce(array_agg(x), '{}') from (
    select b->>'mon' as x from jsonb_array_elements(coalesce(p_draft->'bans', '[]')) b where b->>'mon' is not null
    union all
    select a.v from jsonb_each(coalesce(p_draft->'anchors', '{}')) e, jsonb_array_elements_text(e.value) a(v)
    union all
    select p->>'mon' from jsonb_array_elements(coalesce(p_draft->'picks', '[]')) p
  ) t
$$;

-- Deals anchors round-robin in draft order from what's left, Mid bucket first (SPEC section 8).
-- Other buckets only fill in if bans left too few Mid Pokémon.
create or replace function public._deal_anchors(p_pool jsonb, p_settings jsonb, p_draft jsonb)
returns jsonb language plpgsql volatile as $$
declare
  ord jsonb := p_pool->'order';
  np int := jsonb_array_length(ord);
  per int := (p_settings->>'anchorsPerPlayer')::int;
  taken text[] := public._draft_taken(p_draft);
  ids text[];
  result jsonb := '{}';
  k int;
begin
  select array_agg(id order by pref, rnd) into ids from (
    select m->>'id' as id,
           case m->>'bucket' when 'Mid' then 0 when 'Niche' then 1 else 2 end as pref,
           random() as rnd
      from jsonb_array_elements(p_pool->'pool') m
     where not (m->>'id' = any (taken))
  ) c;
  for i in 0 .. np - 1 loop
    result := result || jsonb_build_object(ord->>i, '[]'::jsonb);
  end loop;
  for a in 0 .. per - 1 loop
    for i in 0 .. np - 1 loop
      k := a * np + i + 1;
      if ids is not null and k <= array_length(ids, 1) then
        result := jsonb_set(result, array[ord->>i], (result->(ord->>i)) || to_jsonb(ids[k]));
      end if;
    end loop;
  end loop;
  return result;
end $$;

-- Moves to the next turn: after the last ban, deal anchors and start the picks; after the last pick, done.
create or replace function public._draft_advance(rec public.rooms, d jsonb)
returns jsonb language plpgsql volatile as $$
declare
  np int := jsonb_array_length(rec.pool->'order');
  rounds int := (rec.settings->>'picksPerPlayer')::int - (rec.settings->>'anchorsPerPlayer')::int;
  timer int := (rec.settings->>'pickTimerSec')::int;
  extra int := 0;
begin
  d := d || jsonb_build_object('turn', (d->>'turn')::int + 1, 'seq', (d->>'seq')::int + 1);
  if d->>'phase' = 'ban' and (d->>'turn')::int >= np then
    d := d || jsonb_build_object('phase', 'pick', 'turn', 0);
    d := d || jsonb_build_object('anchors', public._deal_anchors(rec.pool, rec.settings, d));
    extra := 5; -- a few seconds to look at the anchors
  end if;
  if d->>'phase' = 'pick' and (d->>'turn')::int >= np * rounds then
    return d || jsonb_build_object('phase', 'done', 'deadline', null, 'endedAt', now());
  end if;
  return d || jsonb_build_object('deadline', now() + make_interval(secs => timer + extra));
end $$;

-- Locks a room that is drafting.
create or replace function public._draft_room(p_code text)
returns public.rooms language plpgsql as $$
declare rec public.rooms;
begin
  select * into rec from public.rooms where code = upper(p_code) for update;
  if rec.id is null then raise exception 'There is no room %.', upper(p_code); end if;
  if rec.status <> 'draft' or rec.draft is null or rec.draft->>'phase' not in ('ban', 'pick') then
    raise exception 'The draft isn''t running.';
  end if;
  return rec;
end $$;

-- The host starts the draft from the Pool Ready screen.
create or replace function public.start_draft(p_code text, p_actor uuid)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare
  rec public.rooms;
  d jsonb;
  dealt jsonb;
begin
  rec := public._host_room(p_code, p_actor);
  if rec.status not in ('pool', 'rules') or rec.pool is null then raise exception 'Roll the pool first.'; end if;
  d := jsonb_build_object(
    'phase', case when coalesce((rec.settings->>'banPhase')::boolean, false) then 'ban' else 'pick' end,
    'turn', 0, 'seq', 0,
    'bans', '[]'::jsonb, 'anchors', '{}'::jsonb, 'picks', '[]'::jsonb,
    'deadline', now() + make_interval(secs => (rec.settings->>'pickTimerSec')::int),
    'startedAt', now());
  if d->>'phase' = 'pick' then
    -- No bans: keep the anchors already shown on the Pool Ready screen.
    if jsonb_typeof(rec.pool->'anchors') = 'object' then
      select coalesce(jsonb_object_agg(e.key, coalesce(x.ids, '[]'::jsonb)), '{}'::jsonb)
        into dealt
        from jsonb_each(rec.pool->'anchors') e
        left join lateral (select jsonb_agg(m->'id') as ids from jsonb_array_elements(e.value) m) x on true;
    else
      dealt := public._deal_anchors(rec.pool, rec.settings, d);
    end if;
    d := d || jsonb_build_object('anchors', dealt);
    if jsonb_array_length(rec.pool->'order') * ((rec.settings->>'picksPerPlayer')::int - (rec.settings->>'anchorsPerPlayer')::int) <= 0 then
      d := d || jsonb_build_object('phase', 'done', 'deadline', null);
    end if;
  end if;
  update public.rooms set status = 'draft', draft = d, updated_at = now() where id = rec.id returning * into rec;
  return rec;
end $$;

-- A ban or a pick by the player whose turn it is.
create or replace function public.draft_act(p_code text, p_actor uuid, p_seq int, p_mon text)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare
  rec public.rooms;
  d jsonb;
  who text;
  field text;
begin
  rec := public._draft_room(p_code);
  d := rec.draft;
  if (d->>'seq')::int is distinct from p_seq then raise exception 'Too late: that turn already passed.'; end if;
  who := public._draft_turn_player(rec.pool, d);
  if who is distinct from p_actor::text then raise exception 'It isn''t your turn.'; end if;
  if not exists (select 1 from jsonb_array_elements(rec.pool->'pool') m where m->>'id' = p_mon) then
    raise exception 'That Pokémon isn''t in the pool.';
  end if;
  if p_mon = any (public._draft_taken(d)) then raise exception 'That Pokémon is already taken.'; end if;
  field := case when d->>'phase' = 'ban' then 'bans' else 'picks' end;
  d := jsonb_set(d, array[field], (d->field) || jsonb_build_array(jsonb_build_object('player', who, 'mon', p_mon, 'auto', false)));
  d := public._draft_advance(rec, d);
  update public.rooms set draft = d, updated_at = now() where id = rec.id returning * into rec;
  return rec;
end $$;

-- When a turn's time is up, any phone can call this. The server checks the clock itself.
-- A late ban is skipped; a late pick takes one of the 3 most-used Pokémon left in the best bucket left.
create or replace function public.draft_timeout(p_code text, p_seq int)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare
  rec public.rooms;
  d jsonb;
  who text;
  mon text;
begin
  select * into rec from public.rooms where code = upper(p_code) for update;
  if rec.id is null then raise exception 'There is no room %.', upper(p_code); end if;
  d := rec.draft;
  -- Someone else's phone got there first, or the turn changed: nothing to do.
  if rec.status <> 'draft' or d is null or d->>'phase' not in ('ban', 'pick')
     or (d->>'seq')::int is distinct from p_seq or now() < (d->>'deadline')::timestamptz then
    return rec;
  end if;
  who := public._draft_turn_player(rec.pool, d);
  if d->>'phase' = 'ban' then
    d := jsonb_set(d, '{bans}', (d->'bans') || jsonb_build_array(jsonb_build_object('player', who, 'mon', null, 'auto', true)));
  else
    select id into mon from (
      select m->>'id' as id
        from jsonb_array_elements(rec.pool->'pool') m
       where not (m->>'id' = any (public._draft_taken(d)))
       order by case m->>'bucket' when 'Top' then 0 when 'Mid' then 1 else 2 end, (m->>'usage')::numeric desc
       limit 3
    ) best order by random() limit 1;
    if mon is null then raise exception 'The pool ran out.'; end if;
    d := jsonb_set(d, '{picks}', (d->'picks') || jsonb_build_array(jsonb_build_object('player', who, 'mon', mon, 'auto', true)));
  end if;
  d := public._draft_advance(rec, d);
  update public.rooms set draft = d, updated_at = now() where id = rec.id returning * into rec;
  return rec;
end $$;

-- Room status moves, now including leaving a draft (the host can call it off and go back to the lobby).
create or replace function public.set_room_status(p_code text, p_actor uuid, p_status text)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare rec public.rooms;
begin
  rec := public._host_room(p_code, p_actor);
  if not (
    (p_status = 'lobby' and rec.status in ('pool', 'rules', 'draft'))
    or (p_status = 'rules' and rec.status = 'pool')
    or (p_status = 'pool' and rec.status = 'rules')
  ) then
    raise exception 'Can''t go from % to %.', rec.status, p_status;
  end if;
  update public.rooms
     set status = p_status,
         pool = case when p_status = 'lobby' then null else pool end,
         draft = case when p_status = 'lobby' then null else draft end,
         updated_at = now()
   where id = rec.id returning * into rec;
  return rec;
end $$;

revoke all on function public._draft_turn_player(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public._draft_taken(jsonb) from public, anon, authenticated;
revoke all on function public._deal_anchors(jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public._draft_advance(public.rooms, jsonb) from public, anon, authenticated;
revoke all on function public._draft_room(text) from public, anon, authenticated;
grant execute on function public.server_time() to anon, authenticated;
grant execute on function public.start_draft(text, uuid) to anon, authenticated;
grant execute on function public.draft_act(text, uuid, int, text) to anon, authenticated;
grant execute on function public.draft_timeout(text, int) to anon, authenticated;
grant execute on function public.set_room_status(text, uuid, text) to anon, authenticated;
