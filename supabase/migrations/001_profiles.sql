-- Slice 4: player profiles.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this whole file > Run.
-- Safe to run again: it only creates what is missing.
--
-- Security model (see NOTES.md "Security / RLS tradeoff"): no accounts, everyone uses the
-- anon key. Anyone can READ profiles. Nobody can write the table directly; writes go through
-- the two functions below, which check the input.

create table if not exists public.profiles (
  id               uuid primary key default gen_random_uuid(),
  display_name     text not null,
  showdown_name    text,                       -- needed later to match replays to players
  trainer          jsonb not null default '{}'::jsonb,  -- hat, hatColor, hair, skin, shirt, pants, shoes
  sidekick         text,                       -- Pokémon id from the format data, e.g. 'garchomp'
  pin_hash         text,                       -- unused in v1; reserved for the v1.1 PIN feature
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create unique index if not exists profiles_display_name_key on public.profiles (lower(display_name));

alter table public.profiles enable row level security;

drop policy if exists "profiles are readable by everyone" on public.profiles;
create policy "profiles are readable by everyone" on public.profiles for select using (true);
-- No insert/update/delete policies: direct writes are denied.

-- Checks shared by both write functions.
create or replace function public._check_profile(p_name text, p_showdown text, p_trainer jsonb, p_sidekick text)
returns void language plpgsql as $$
begin
  if p_name is null or length(trim(p_name)) < 1 or length(trim(p_name)) > 20 then
    raise exception 'Name must be 1 to 20 characters.';
  end if;
  if p_showdown is not null and length(p_showdown) > 30 then
    raise exception 'Showdown username is too long.';
  end if;
  if p_trainer is null or jsonb_typeof(p_trainer) <> 'object' or length(p_trainer::text) > 1000 then
    raise exception 'Trainer look is not valid.';
  end if;
  if p_sidekick is not null and p_sidekick !~ '^[a-z0-9]{1,40}$' then
    raise exception 'Sidekick is not valid.';
  end if;
end $$;

create or replace function public.create_profile(p_name text, p_showdown text, p_trainer jsonb, p_sidekick text)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare row public.profiles;
begin
  perform public._check_profile(p_name, p_showdown, p_trainer, p_sidekick);
  insert into public.profiles (display_name, showdown_name, trainer, sidekick)
  values (trim(p_name), nullif(trim(p_showdown), ''), p_trainer, p_sidekick)
  returning * into row;
  return row;
exception when unique_violation then
  raise exception 'There is already a player called %.', trim(p_name);
end $$;

create or replace function public.update_profile(p_id uuid, p_name text, p_showdown text, p_trainer jsonb, p_sidekick text)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare row public.profiles;
begin
  perform public._check_profile(p_name, p_showdown, p_trainer, p_sidekick);
  update public.profiles
     set display_name = trim(p_name), showdown_name = nullif(trim(p_showdown), ''),
         trainer = p_trainer, sidekick = p_sidekick, updated_at = now()
   where id = p_id
  returning * into row;
  if row.id is null then raise exception 'Player not found.'; end if;
  return row;
exception when unique_violation then
  raise exception 'There is already a player called %.', trim(p_name);
end $$;

revoke all on function public._check_profile(text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_profile(text, text, jsonb, text) to anon, authenticated;
grant execute on function public.update_profile(uuid, text, text, jsonb, text) to anon, authenticated;

-- Starting players, so everyone can pick themselves on day one.
insert into public.profiles (display_name) values ('John'), ('Connor'), ('Hayden')
on conflict do nothing;
