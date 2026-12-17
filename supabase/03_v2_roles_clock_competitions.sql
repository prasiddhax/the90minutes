-- =====================================================
--  THE 90 MINUTES — UPDATE 3
--  Team roles · automatic match clock · many competitions
--  national teams · player bios & career history
--  Run ONCE in Supabase → SQL Editor. Your existing data is kept.
-- =====================================================

-- ---------------------------------------------------------------
-- 1) TEAM ACCESS: a profile + role for every admin user
-- ---------------------------------------------------------------
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text not null default 'editor' check (role in ('owner','admin','editor','reporter')),
  created_at timestamptz not null default now()
);

-- Everyone who already has a login becomes an owner (that's you)
insert into profiles (id, email, role)
select id, email, 'owner' from auth.users
on conflict (id) do nothing;

-- New logins get the role chosen in the invite (or 'editor')
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    case
      when not exists (select 1 from public.profiles) then 'owner'
      when new.raw_user_meta_data->>'role' in ('admin','editor','reporter') then new.raw_user_meta_data->>'role'
      else 'editor'
    end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper used by the security rules below
create or replace function public.has_role(roles text[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any(roles));
$$;

alter table profiles enable row level security;
create policy "see own profile or owner sees all" on profiles for select to authenticated
  using (id = auth.uid() or public.has_role(array['owner','admin']));
create policy "owner manages roles" on profiles for update to authenticated
  using (public.has_role(array['owner'])) with check (public.has_role(array['owner']));
create policy "owner removes people" on profiles for delete to authenticated
  using (public.has_role(array['owner']) and id <> auth.uid());
grant select, update, delete on profiles to authenticated;

-- ---------------------------------------------------------------
-- 2) COMPETITIONS: leagues, cups, internationals; men & women
-- ---------------------------------------------------------------
alter table competitions add column if not exists short_name text;
alter table competitions add column if not exists type       text not null default 'league' check (type in ('league','cup','international'));
alter table competitions add column if not exists gender     text not null default 'men' check (gender in ('men','women'));
alter table competitions add column if not exists logo_url   text;
alter table competitions add column if not exists sort_order int  not null default 100;
alter table competitions add column if not exists is_active  boolean not null default true;

update competitions set short_name = coalesce(short_name, 'NFL'), sort_order = 1 where slug = 'nfl';

-- Starter list — rename, add or switch off any of these in Admin → Competitions
insert into competitions (name, slug, short_name, type, gender, sort_order) values
  ('A Division League',         'a-division',     'A Div',  'league',        'men',   2),
  ('B Division League',         'b-division',     'B Div',  'league',        'men',   3),
  ('National Women''s League',  'womens-league',  'NWL',    'league',        'women', 4),
  ('Nepal men — internationals','nepal-men',      'Nepal',  'international', 'men',   0),
  ('Nepal women — internationals','nepal-women',  'Nepal W','international', 'women', 0)
on conflict (slug) do nothing;

-- Every competition gets a current season so it's usable straight away
insert into seasons (competition_id, name, slug, is_current)
select c.id, '2026/27', '2026-27', true from competitions c
where not exists (select 1 from seasons s where s.competition_id = c.id);

-- ---------------------------------------------------------------
-- 3) TEAMS: clubs AND national teams (we keep the table name "clubs")
-- ---------------------------------------------------------------
alter table clubs add column if not exists team_type text not null default 'club' check (team_type in ('club','national'));
alter table clubs add column if not exists gender    text not null default 'men' check (gender in ('men','women'));
alter table clubs add column if not exists country   text default 'Nepal';

insert into clubs (name, short_name, slug, team_type, gender, country, city) values
  ('Nepal',        'Nepal',   'nepal',        'national', 'men',   'Nepal', 'Kathmandu'),
  ('Nepal Women',  'Nepal W', 'nepal-women',  'national', 'women', 'Nepal', 'Kathmandu')
on conflict (slug) do nothing;

-- Which players are in which national (or other) squad, with that squad's shirt number
create table if not exists team_players (
  team_id   bigint not null references clubs(id) on delete cascade,
  player_id bigint not null references players(id) on delete cascade,
  number    int,
  is_active boolean not null default true,
  primary key (team_id, player_id)
);

-- ---------------------------------------------------------------
-- 4) PLAYERS: bio, gender, career history with past stats
-- ---------------------------------------------------------------
alter table players add column if not exists bio    text;
alter table players add column if not exists gender text not null default 'men' check (gender in ('men','women'));

create table if not exists player_career (
  id          bigint generated always as identity primary key,
  player_id   bigint not null references players(id) on delete cascade,
  team_name   text not null,                 -- e.g. 'Machhindra FC'
  club_id     bigint references clubs(id) on delete set null,
  competition text,                          -- e.g. 'A Division League'
  from_year   int,
  to_year     int,                           -- empty = still there
  apps        int not null default 0,        -- stats from BEFORE the site existed
  goals       int not null default 0,
  assists     int not null default 0,
  sort_order  int not null default 0
);

-- ---------------------------------------------------------------
-- 5) AUTOMATIC MATCH CLOCK
-- ---------------------------------------------------------------
-- period: NS (not started) 1H, HT, 2H, ET1, ETB (extra-time break), ET2, PEN, FT
alter table matches add column if not exists period            text not null default 'NS'
  check (period in ('NS','1H','HT','2H','ET1','ETB','ET2','PEN','FT'));
alter table matches add column if not exists period_started_at timestamptz;
alter table matches add column if not exists clock_offset      int not null default 0;   -- seconds, for "correct clock"
alter table matches add column if not exists home_pens         int;
alter table matches add column if not exists away_pens         int;
alter table matches add column if not exists stage             text;                     -- e.g. 'Group A', 'Final'

update matches set period = case status when 'finished' then 'FT' when 'halftime' then 'HT' when 'live' then '2H' else 'NS' end
where period = 'NS' and status <> 'scheduled';
update matches set period_started_at = now() - ((coalesce(minute, 46) - 46) * interval '1 minute')
where period = '2H' and period_started_at is null;

alter table match_events add column if not exists extra_minute int;   -- the "+2" in 45+2'

-- ---------------------------------------------------------------
-- 6) SECURITY: who can change what
--    owner/admin: everything · editor: news · reporter: matches & events
-- ---------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['competitions','seasons','clubs','players','matches','match_events','articles','team_players','player_career']
  loop
    execute format('drop policy if exists "admin write" on %I', t);
  end loop;
end $$;

alter table team_players  enable row level security;
alter table player_career enable row level security;
create policy "public read" on team_players  for select using (true);
create policy "public read" on player_career for select using (true);

-- Owners & admins: everything
do $$
declare t text;
begin
  foreach t in array array['competitions','seasons','clubs','players','team_players','player_career']
  loop
    execute format('create policy "staff write" on %I for all to authenticated using (public.has_role(array[''owner'',''admin''])) with check (public.has_role(array[''owner'',''admin'']))', t);
  end loop;
end $$;

-- Matches & live events: owners, admins and reporters
create policy "scorers write" on matches for all to authenticated
  using (public.has_role(array['owner','admin','reporter'])) with check (public.has_role(array['owner','admin','reporter']));
create policy "scorers write" on match_events for all to authenticated
  using (public.has_role(array['owner','admin','reporter'])) with check (public.has_role(array['owner','admin','reporter']));

-- News: owners, admins and editors
create policy "writers write" on articles for all to authenticated
  using (public.has_role(array['owner','admin','editor'])) with check (public.has_role(array['owner','admin','editor']));

-- Image uploads: any team member
drop policy if exists "media admin upload" on storage.objects;
drop policy if exists "media admin update" on storage.objects;
drop policy if exists "media admin delete" on storage.objects;
create policy "media team upload" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.has_role(array['owner','admin','editor','reporter']));
create policy "media team update" on storage.objects for update to authenticated using (bucket_id = 'media' and public.has_role(array['owner','admin','editor','reporter']));
create policy "media team delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.has_role(array['owner','admin']));

-- Table access for the website key and logged-in users
grant select on team_players, player_career to anon, authenticated;
grant insert, update, delete on team_players, player_career to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Live updates for the new columns are already on (matches is in the realtime list)
select 'Update 3 done' as result;
