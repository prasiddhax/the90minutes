-- COMPETITION HUBS (/nfl, /saff…) + TEAM OF THE WEEK + past champions
-- Run once in Supabase → SQL Editor.

-- 1) Hub settings on each competition
alter table competitions add column if not exists hub_slug    text;
alter table competitions add column if not exists featured    boolean not null default false;
alter table competitions add column if not exists brand_color text;
alter table competitions add column if not exists cover_url   text;
alter table competitions add column if not exists intro       text;
create unique index if not exists competitions_hub_slug on competitions(hub_slug) where hub_slug is not null;

update competitions set hub_slug = 'nfl'           where slug = 'nfl'                  and hub_slug is null;
update competitions set hub_slug = 'wc-qualifiers' where slug = 'world-cup-qualifiers' and hub_slug is null;
update competitions set hub_slug = 'saff'          where slug = 'saff-championship'    and hub_slug is null;
update competitions set hub_slug = slug            where hub_slug is null;
update competitions set featured = true            where slug = 'nfl';

-- 2) News tagged to a competition
alter table articles add column if not exists competition_id bigint references competitions(id) on delete set null;

-- 3) Champions of each season
alter table seasons add column if not exists champion_club_id bigint references clubs(id) on delete set null;

-- 4) Auctions can belong to a competition (shows on its hub)
alter table auctions add column if not exists competition_id bigint references competitions(id) on delete set null;
update auctions set competition_id = (select id from competitions where slug = 'nfl') where competition_id is null;

-- 5) Team of the Week
create table if not exists totw (
  id           bigint generated always as identity primary key,
  season_id    bigint not null references seasons(id) on delete cascade,
  title        text not null,                   -- "Matchweek 5"
  formation    text not null default '4-3-3',
  star_id      bigint references players(id) on delete set null,  -- player of the week
  note         text,
  published    boolean not null default false,
  created_at   timestamptz not null default now()
);
create table if not exists totw_slots (
  totw_id   bigint not null references totw(id) on delete cascade,
  slot      int    not null check (slot between 0 and 10),   -- 0 = goalkeeper
  player_id bigint not null references players(id) on delete cascade,
  primary key (totw_id, slot)
);

alter table totw       enable row level security;
alter table totw_slots enable row level security;
drop policy if exists "public read" on totw;       create policy "public read" on totw       for select using (published or public.has_role(array['owner','admin','editor','reporter']));
drop policy if exists "public read" on totw_slots; create policy "public read" on totw_slots for select using (true);
drop policy if exists "staff write" on totw;       create policy "staff write" on totw       for all to authenticated using (public.has_role(array['owner','admin','editor'])) with check (public.has_role(array['owner','admin','editor']));
drop policy if exists "staff write" on totw_slots; create policy "staff write" on totw_slots for all to authenticated using (public.has_role(array['owner','admin','editor'])) with check (public.has_role(array['owner','admin','editor']));

grant select on totw, totw_slots to anon, authenticated;
grant insert, update, delete on totw, totw_slots to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
