-- PLAYER AUCTION: live tracker, purses, fan polls and price guesses
-- Run once in Supabase → SQL Editor.

create table if not exists auctions (
  id             bigint generated always as identity primary key,
  name           text not null,
  slug           text not null unique,
  starts_at      timestamptz,
  status         text not null default 'upcoming' check (status in ('upcoming','live','done')),
  purse          bigint not null default 0,      -- rupees each club can spend (0 = no limit)
  max_squad      int    not null default 0,      -- players each club can buy (0 = no limit)
  current_lot_id bigint,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now()
);

create table if not exists auction_clubs (
  auction_id bigint not null references auctions(id) on delete cascade,
  club_id    bigint not null references clubs(id) on delete cascade,
  purse      bigint,                              -- optional different purse for this club
  primary key (auction_id, club_id)
);

create table if not exists auction_lots (
  id          bigint generated always as identity primary key,
  auction_id  bigint not null references auctions(id) on delete cascade,
  player_id   bigint references players(id) on delete set null,
  name        text not null,
  position    text,
  photo_url   text,
  from_club   text,
  base_price  bigint not null default 0,
  status      text not null default 'pending' check (status in ('pending','sold','unsold')),
  club_id     bigint references clubs(id) on delete set null,
  price       bigint,
  sold_at     timestamptz,
  featured    boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists auction_lots_auction on auction_lots(auction_id);

do $$ begin
  alter table auctions add constraint auctions_current_lot_fk foreign key (current_lot_id) references auction_lots(id) on delete set null;
exception when duplicate_object then null; end $$;

-- Fan polls: "Who will buy him?" and "Guess the top price"
create table if not exists auction_votes (
  lot_id     bigint not null references auction_lots(id) on delete cascade,
  club_id    bigint not null references clubs(id) on delete cascade,
  device_id  text not null,
  created_at timestamptz not null default now(),
  primary key (lot_id, device_id)
);
create table if not exists auction_guesses (
  auction_id bigint not null references auctions(id) on delete cascade,
  device_id  text not null,
  guess      bigint not null check (guess > 0 and guess < 100000000000),
  created_at timestamptz not null default now(),
  primary key (auction_id, device_id)
);

-- When a player already on the site is sold, move him to his new club automatically
create or replace function public.auction_move_player() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.player_id is not null and new.status = 'sold' and new.club_id is not null
     and (old.status is distinct from 'sold' or old.club_id is distinct from new.club_id) then
    update players set club_id = new.club_id where id = new.player_id;
  end if;
  return new;
end $$;
drop trigger if exists auction_move_player on auction_lots;
create trigger auction_move_player after update on auction_lots for each row execute function public.auction_move_player();

-- Security
alter table auctions        enable row level security;
alter table auction_clubs   enable row level security;
alter table auction_lots    enable row level security;
alter table auction_votes   enable row level security;
alter table auction_guesses enable row level security;

drop policy if exists "public read" on auctions;        create policy "public read" on auctions        for select using (true);
drop policy if exists "public read" on auction_clubs;   create policy "public read" on auction_clubs   for select using (true);
drop policy if exists "public read" on auction_lots;    create policy "public read" on auction_lots    for select using (true);
drop policy if exists "public read" on auction_votes;   create policy "public read" on auction_votes   for select using (true);
drop policy if exists "public read" on auction_guesses; create policy "public read" on auction_guesses for select using (true);

drop policy if exists "staff write" on auctions;      create policy "staff write" on auctions      for all to authenticated using (public.has_role(array['owner','admin','editor','reporter'])) with check (public.has_role(array['owner','admin','editor','reporter']));
drop policy if exists "staff write" on auction_clubs; create policy "staff write" on auction_clubs for all to authenticated using (public.has_role(array['owner','admin','editor','reporter'])) with check (public.has_role(array['owner','admin','editor','reporter']));
drop policy if exists "staff write" on auction_lots;  create policy "staff write" on auction_lots  for all to authenticated using (public.has_role(array['owner','admin','editor','reporter'])) with check (public.has_role(array['owner','admin','editor','reporter']));

-- Fans can vote once per player and guess once per auction (only while it's open)
drop policy if exists "fans vote" on auction_votes;
create policy "fans vote" on auction_votes for insert to anon, authenticated
  with check (exists (select 1 from auction_lots l where l.id = lot_id and l.status = 'pending'));
drop policy if exists "fans guess" on auction_guesses;
create policy "fans guess" on auction_guesses for insert to anon, authenticated
  with check (exists (select 1 from auctions a where a.id = auction_id and a.status = 'upcoming'));

grant select on auctions, auction_clubs, auction_lots, auction_votes, auction_guesses to anon, authenticated;
grant insert, update, delete on auctions, auction_clubs, auction_lots to authenticated;
grant insert on auction_votes, auction_guesses to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Live updates
do $$ begin alter publication supabase_realtime add table auctions;     exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table auction_lots; exception when duplicate_object then null; end $$;
