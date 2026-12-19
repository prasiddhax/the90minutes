-- RICHER CLUB PAGES: cover, people, stadium, kits, socials, sponsors, honours, club news, captain, fan poll
-- Run once in Supabase → SQL Editor.

alter table clubs add column if not exists cover_url          text;
alter table clubs add column if not exists nickname           text;
alter table clubs add column if not exists history            text;
alter table clubs add column if not exists coach_photo        text;
alter table clubs add column if not exists coach_nationality  text;
alter table clubs add column if not exists coach_since        int;
alter table clubs add column if not exists owner_name         text;
alter table clubs add column if not exists owner_title        text;      -- "Owner", "President", "Chairman"
alter table clubs add column if not exists owner_photo        text;
alter table clubs add column if not exists marquee_player_id  bigint references players(id) on delete set null;
alter table clubs add column if not exists captain_id         bigint references players(id) on delete set null;
alter table clubs add column if not exists stadium_photo      text;
alter table clubs add column if not exists stadium_capacity   int;
alter table clubs add column if not exists stadium_map_url    text;
alter table clubs add column if not exists color2             text;      -- second club colour
alter table clubs add column if not exists home_kit           text;      -- e.g. "Red shirt, white shorts"
alter table clubs add column if not exists away_kit           text;
alter table clubs add column if not exists facebook           text;
alter table clubs add column if not exists instagram          text;
alter table clubs add column if not exists x_url              text;
alter table clubs add column if not exists tiktok             text;
alter table clubs add column if not exists youtube            text;
alter table clubs add column if not exists website            text;

-- Sponsors / backers
create table if not exists club_sponsors (
  id         bigint generated always as identity primary key,
  club_id    bigint not null references clubs(id) on delete cascade,
  name       text not null,
  role       text,               -- "Main partner", "Kit sponsor", "Backed by"
  logo_url   text,
  url        text,
  sort_order int not null default 0
);

-- Honours added by hand (older titles). Titles from Admin → Competitions → Champions are added automatically.
create table if not exists club_honours (
  id          bigint generated always as identity primary key,
  club_id     bigint not null references clubs(id) on delete cascade,
  title       text not null,     -- "Martyrs Memorial A Division League"
  years       text,              -- "2015, 2018, 2023"
  kind        text not null default 'title',   -- title | cup | runner-up
  sort_order  int not null default 0
);

-- News about clubs (an article can be about several clubs)
create table if not exists article_clubs (
  article_id bigint not null references articles(id) on delete cascade,
  club_id    bigint not null references clubs(id) on delete cascade,
  primary key (article_id, club_id)
);

-- Fan poll: "Best player this season?"
create table if not exists club_poll_votes (
  club_id    bigint not null references clubs(id) on delete cascade,
  season     text   not null,
  player_id  bigint not null references players(id) on delete cascade,
  device_id  text   not null,
  created_at timestamptz not null default now(),
  primary key (club_id, season, device_id)
);

alter table club_sponsors   enable row level security;
alter table club_honours    enable row level security;
alter table article_clubs   enable row level security;
alter table club_poll_votes enable row level security;

drop policy if exists "public read" on club_sponsors;   create policy "public read" on club_sponsors   for select using (true);
drop policy if exists "public read" on club_honours;    create policy "public read" on club_honours    for select using (true);
drop policy if exists "public read" on article_clubs;   create policy "public read" on article_clubs   for select using (true);
drop policy if exists "public read" on club_poll_votes; create policy "public read" on club_poll_votes for select using (true);

drop policy if exists "staff write" on club_sponsors; create policy "staff write" on club_sponsors for all to authenticated using (public.has_role(array['owner','admin','editor'])) with check (public.has_role(array['owner','admin','editor']));
drop policy if exists "staff write" on club_honours;  create policy "staff write" on club_honours  for all to authenticated using (public.has_role(array['owner','admin','editor'])) with check (public.has_role(array['owner','admin','editor']));
drop policy if exists "staff write" on article_clubs; create policy "staff write" on article_clubs for all to authenticated using (public.has_role(array['owner','admin','editor','reporter'])) with check (public.has_role(array['owner','admin','editor','reporter']));
drop policy if exists "fans vote" on club_poll_votes;
create policy "fans vote" on club_poll_votes for insert to anon, authenticated
  with check (exists (select 1 from players p where p.id = player_id and p.club_id = club_poll_votes.club_id));

grant select on club_sponsors, club_honours, article_clubs, club_poll_votes to anon, authenticated;
grant insert, update, delete on club_sponsors, club_honours, article_clubs to authenticated;
grant insert on club_poll_votes to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
