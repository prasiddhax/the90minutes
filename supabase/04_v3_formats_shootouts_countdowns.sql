-- =====================================================
--  THE NINETY MINUTES — UPDATE 4
--  Competition formats (league / groups / knockout) · added time
--  penalty shootouts · event countdowns · readable match addresses
--  Run ONCE in Supabase → SQL Editor. Existing data is kept.
-- =====================================================

-- ---------------------------------------------------------------
-- 1) STAGES & GROUPS — every competition format
--    league   = one table (e.g. NFL league phase, A Division)
--    groups   = several tables (Group A, B…) e.g. World Cup qualifiers
--    knockout = bracket (quarter-finals → final)
--    friendly = results only, no table
-- ---------------------------------------------------------------
create table if not exists stages (
  id             bigint generated always as identity primary key,
  season_id      bigint not null references seasons(id) on delete cascade,
  name           text not null,
  type           text not null default 'league' check (type in ('league','groups','knockout','friendly')),
  sort_order     int  not null default 0,
  qualify_count  int  not null default 0,   -- top N highlighted green (go through)
  relegate_count int  not null default 0    -- bottom N highlighted red
);

create table if not exists groups (
  id         bigint generated always as identity primary key,
  stage_id   bigint not null references stages(id) on delete cascade,
  name       text not null,                 -- 'Group A'
  sort_order int  not null default 0
);

create table if not exists group_teams (
  group_id bigint not null references groups(id) on delete cascade,
  team_id  bigint not null references clubs(id) on delete cascade,
  primary key (group_id, team_id)
);

alter table matches add column if not exists stage_id   bigint references stages(id) on delete set null;
alter table matches add column if not exists group_id   bigint references groups(id) on delete set null;
alter table matches add column if not exists round_name text;     -- knockout rounds: 'Semi-final', 'Final'
update matches set round_name = stage where round_name is null and stage is not null;

-- ---------------------------------------------------------------
-- 2) ADDED TIME (the 4th official's board) for each half
-- ---------------------------------------------------------------
alter table matches add column if not exists added_1h  int;
alter table matches add column if not exists added_2h  int;
alter table matches add column if not exists added_et1 int;
alter table matches add column if not exists added_et2 int;

-- ---------------------------------------------------------------
-- 3) PENALTY SHOOTOUTS — kick by kick
-- ---------------------------------------------------------------
create table if not exists shootout_kicks (
  id          bigint generated always as identity primary key,
  match_id    bigint not null references matches(id) on delete cascade,
  club_id     bigint not null references clubs(id),
  player_id   bigint references players(id) on delete set null,
  player_name text,                          -- when the player isn't in the squad list
  kick_no     int  not null,
  scored      boolean not null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 4) COUNTDOWNS for any event (auction, season launch, draw…)
-- ---------------------------------------------------------------
create table if not exists countdowns (
  id          bigint generated always as identity primary key,
  title       text not null,                 -- 'NFL Player Auction'
  subtitle    text,                          -- 'Live from Kathmandu'
  starts_at   timestamptz not null,
  link_url    text,
  link_label  text,
  image_url   text,
  live_hours  int  not null default 0,       -- show "Happening now" for this many hours after start
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 5) READABLE MATCH ADDRESSES: /match/kathmandu-rayzrs-fc-vs-fc-chitwan-2026-12-20
-- ---------------------------------------------------------------
alter table matches add column if not exists slug text;

create or replace function public.set_match_slug()
returns trigger language plpgsql as $$
declare base text;
begin
  select lower(h.slug || '-vs-' || a.slug || '-' || to_char(new.kickoff_at at time zone 'Asia/Kathmandu', 'YYYY-MM-DD'))
    into base
  from clubs h, clubs a where h.id = new.home_club_id and a.id = new.away_club_id;
  new.slug := base;
  if exists (select 1 from matches m where m.slug = base and m.id <> new.id) then
    new.slug := base || '-' || new.id;   -- same teams twice on one day (rare)
  end if;
  return new;
end $$;

drop trigger if exists match_slug on matches;
create trigger match_slug before insert or update of home_club_id, away_club_id, kickoff_at on matches
  for each row execute function public.set_match_slug();

update matches set kickoff_at = kickoff_at;   -- fills in addresses for existing matches
create unique index if not exists matches_slug_key on matches(slug);

-- ---------------------------------------------------------------
-- 6) FORMATS FOR EXISTING COMPETITIONS
-- ---------------------------------------------------------------
-- Every current season gets a first stage, and its matches are put in it
insert into stages (season_id, name, type, sort_order, qualify_count, relegate_count)
select s.id,
       case c.type when 'league' then 'League' when 'cup' then 'Knockout' else 'Matches' end,
       case c.type when 'league' then 'league' when 'cup' then 'knockout' else 'friendly' end,
       0, 0, case c.type when 'league' then 2 else 0 end
from seasons s join competitions c on c.id = s.competition_id
where not exists (select 1 from stages st where st.season_id = s.id);

update matches m set stage_id = st.id
from stages st where st.season_id = m.season_id and m.stage_id is null and st.sort_order = 0;

-- NFL: league phase, top 4 go to the playoffs
update stages st set name = 'League phase', qualify_count = 4, relegate_count = 0
from seasons s join competitions c on c.id = s.competition_id
where st.season_id = s.id and c.slug = 'nfl' and st.sort_order = 0;

insert into stages (season_id, name, type, sort_order)
select s.id, 'Playoffs', 'knockout', 1
from seasons s join competitions c on c.id = s.competition_id
where c.slug = 'nfl' and s.is_current
  and not exists (select 1 from stages st where st.season_id = s.id and st.type = 'knockout');

-- Nepal internationals: friendlies + World Cup qualifiers + SAFF (rename/add freely in the admin)
update competitions set name = 'International Friendlies', slug = 'friendlies', short_name = 'Friendly' where slug = 'nepal-men';
update competitions set name = 'Women''s International Friendlies', slug = 'womens-friendlies', short_name = 'Friendly' where slug = 'nepal-women';

insert into competitions (name, slug, short_name, type, gender, sort_order) values
  ('FIFA World Cup Qualifiers', 'world-cup-qualifiers', 'WCQ',  'international', 'men', 0),
  ('SAFF Championship',         'saff-championship',    'SAFF', 'international', 'men', 0)
on conflict (slug) do nothing;

insert into seasons (competition_id, name, slug, is_current)
select c.id, '2026/27', '2026-27', true from competitions c
where not exists (select 1 from seasons s where s.competition_id = c.id);

insert into stages (season_id, name, type, sort_order)
select s.id, x.name, x.type, x.ord
from seasons s join competitions c on c.id = s.competition_id
cross join (values ('Group stage', 'groups', 0), ('Knockout', 'knockout', 1)) as x(name, type, ord)
where c.slug in ('world-cup-qualifiers', 'saff-championship')
  and not exists (select 1 from stages st where st.season_id = s.id);

-- ---------------------------------------------------------------
-- 7) SECURITY
-- ---------------------------------------------------------------
alter table stages         enable row level security;
alter table groups         enable row level security;
alter table group_teams    enable row level security;
alter table shootout_kicks enable row level security;
alter table countdowns     enable row level security;

create policy "public read" on stages         for select using (true);
create policy "public read" on groups         for select using (true);
create policy "public read" on group_teams    for select using (true);
create policy "public read" on shootout_kicks for select using (true);
create policy "public read" on countdowns     for select using (true);

create policy "staff write" on stages      for all to authenticated using (public.has_role(array['owner','admin'])) with check (public.has_role(array['owner','admin']));
create policy "staff write" on groups      for all to authenticated using (public.has_role(array['owner','admin'])) with check (public.has_role(array['owner','admin']));
create policy "staff write" on group_teams for all to authenticated using (public.has_role(array['owner','admin'])) with check (public.has_role(array['owner','admin']));
create policy "scorers write" on shootout_kicks for all to authenticated using (public.has_role(array['owner','admin','reporter'])) with check (public.has_role(array['owner','admin','reporter']));
create policy "writers write" on countdowns for all to authenticated using (public.has_role(array['owner','admin','editor'])) with check (public.has_role(array['owner','admin','editor']));

grant select on stages, groups, group_teams, shootout_kicks, countdowns to anon, authenticated;
grant insert, update, delete on stages, groups, group_teams, shootout_kicks, countdowns to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Live updates for shootouts
alter publication supabase_realtime add table shootout_kicks;

select 'Update 4 done' as result;
