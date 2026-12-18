-- =====================================================
--  THE NINETY MINUTES — UPDATE 5
--  Homepage choices · clubs per competition · clean sheets
--  Run ONCE in Supabase → SQL Editor (after update 4).
-- =====================================================

-- 1) Site settings (what the homepage features)
create table if not exists site_settings (
  key   text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into site_settings (key, value) values
  ('homepage', '{"table": {"competition": "nfl", "block": ""}, "scorers": {"competition": "nfl", "scope": "season"}}')
on conflict (key) do nothing;

-- 2) Which teams take part in each season of each competition
create table if not exists competition_teams (
  season_id bigint not null references seasons(id) on delete cascade,
  team_id   bigint not null references clubs(id) on delete cascade,
  primary key (season_id, team_id)
);

-- Start with every team that already has a fixture in that season
insert into competition_teams (season_id, team_id)
select distinct season_id, home_club_id from matches
union
select distinct season_id, away_club_id from matches
on conflict do nothing;

-- 3) Goalkeeper of each team in a match (for clean sheets)
alter table matches add column if not exists home_keeper_id bigint references players(id) on delete set null;
alter table matches add column if not exists away_keeper_id bigint references players(id) on delete set null;

-- 4) Security
alter table site_settings     enable row level security;
alter table competition_teams enable row level security;
create policy "public read" on site_settings     for select using (true);
create policy "public read" on competition_teams for select using (true);
create policy "staff write" on site_settings     for all to authenticated using (public.has_role(array['owner','admin'])) with check (public.has_role(array['owner','admin']));
create policy "staff write" on competition_teams for all to authenticated using (public.has_role(array['owner','admin'])) with check (public.has_role(array['owner','admin']));
grant select on site_settings, competition_teams to anon, authenticated;
grant insert, update, delete on site_settings, competition_teams to authenticated;

select 'Update 5 done' as result;
