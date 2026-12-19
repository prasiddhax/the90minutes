-- NFL CLUB DETAILS — filled from the official club pages on nfl.com.np (checked 18 Dec 2026)
-- Run AFTER 09_club_pages.sql. Safe to run again: it only fills/overwrites these clubs' details.
-- Colour hex codes are close matches to the colour NAMES the league publishes — adjust in Admin if you have the exact ones.
-- Coaches and captains marked "2025" are from last season — confirm them when new-season announcements come.

-- ---------- Kathmandu Rayzrs FC ----------
update clubs set
  founded = 2021, city = 'Kathmandu', ground = 'Dasharath Rangasala',
  about = 'The capital''s club and the first champions of franchise football in Nepal, winning the inaugural 2021 Nepal Super League in front of a home crowd at Dasharath Rangasala.',
  history = 'Formed in March 2021 as Kathmandu''s franchise in Nepal''s first franchise league, the Rayzrs beat Dhangadhi FC 1–0 in the final to lift the first Nepal Super League title. They finished 4th overall in 2023 and 5th in the 2025 league stage, and are now one of the ten clubs of the Nepal Football League. Slogan: #RajdhaniKoSaan.',
  coach = 'Patrick De Wilde', coach_nationality = 'Belgium',
  owner_name = 'Vishnu Kumar Agarwal', owner_title = 'Board director',
  color = '#D7262E', color2 = '#1F4BA5',
  facebook = 'https://www.facebook.com/ktmrayzrs/', instagram = 'https://www.instagram.com/kathmandu_rayzrs/'
where slug = 'kathmandu-rayzrs-fc';

-- ---------- Lalitpur City FC ----------
update clubs set
  founded = 2021, city = 'Lalitpur', ground = 'Chyasal Stadium', nickname = 'The Lakhey',
  about = 'Patan''s club and the most successful side in franchise football in Nepal — Nepal Super League champions in 2023 and 2025.',
  history = 'Formed in March 2021 to represent Patan, Lalitpur City finished 3rd in the first season. They won the 2023 title with a 3–2 final win over Dhangadhi, then went unbeaten through the 2025 league stage and beat Pokhara Thunders 2–1 in the final to become two-time champions. Slogan: #AayoLakhey.',
  coach = 'Ian Gillan',
  owner_name = 'Kalyan Gurung', owner_title = 'Chairman',
  color = '#9E1B32', color2 = '#E2A33B', home_kit = 'Crimson and gold',
  facebook = 'https://www.facebook.com/Lalitpurcityfootballclub/', instagram = 'https://www.instagram.com/lalitpurcityfootballclub/', x_url = 'https://x.com/LalitpurCtyFC'
where slug = 'lalitpur-city-fc';

-- ---------- FC Chitwan (rebranded "Chitwan FC" in Dec 2026) ----------
update clubs set
  founded = 2021, city = 'Bharatpur, Chitwan', ground = 'Krishnapur Sports Stadium', nickname = 'The Herd',
  about = 'Chitwan''s club, now playing as Chitwan FC, whose new crest carries the chital — the spotted deer of the Chitwan grasslands.',
  history = 'One of the original Nepal Super League franchises in March 2021, Chitwan finished bottom in its first two seasons before a breakthrough 2025: a 3–1 comeback win over Dhangadhi in the final league game sent them to the playoffs for the first time. Slogan: #BornOnTheGrasslands.',
  coach = 'Nabin Neupane',
  owner_name = 'Sachin Dhakal', owner_title = 'Board director',
  color = '#7A1F2B', color2 = '#F26B5B',
  facebook = 'https://www.facebook.com/FCchitwan/', instagram = 'https://www.instagram.com/chitwanfc/'
where slug = 'fc-chitwan';
-- To use the new name, also run:  update clubs set name = 'Chitwan FC', short_name = 'Chitwan' where slug = 'fc-chitwan';

-- ---------- Pokhara Thunders FC ----------
update clubs set
  founded = 2021, city = 'Pokhara', ground = 'Pokhara Rangasala', nickname = 'The Thunders',
  about = 'Gandaki''s club from Pokhara — table-toppers in 2023 and Nepal Super League runners-up in 2025.',
  history = 'A founding franchise in March 2021, Pokhara finished 5th in their first season and topped the league table in 2023. In 2025 they won the Eliminator and Qualifier 2 to reach their first final, losing 2–1 to Lalitpur City; captain Ayush Ghalan was named the season''s Most Valuable Player.',
  coach = 'Suman Shrestha',
  owner_name = 'Nirakar Shrestha', owner_title = 'Board director',
  color = '#1E73BE', color2 = '#F58220',
  facebook = 'https://www.facebook.com/pokharathunders/', instagram = 'https://www.instagram.com/pokharathunders/', x_url = 'https://x.com/pokharathunders', youtube = 'https://www.youtube.com/c/PokharaThundersFC'
where slug = 'pokhara-thunders-fc';

-- ---------- Butwal Lumbini FC ----------
update clubs set
  founded = 2021, city = 'Butwal', ground = 'ANFA Technical Centre, Butwal', nickname = 'The Monks',
  about = 'Lumbini Province''s club from Butwal, playoff side in the first Nepal Super League season and winners of its Fair Play award.',
  history = 'Formed in March 2021, Butwal Lumbini won their first match 2–0 against Pokhara Thunders and reached the playoffs, finishing 4th. They placed 6th in 2023 and 7th in 2025 before joining the Nepal Football League.',
  coach = 'Pushpalal Sharma', coach_nationality = 'Bhutan',
  owner_name = 'Nitesh Malpani', owner_title = 'Board director',
  color = '#7B1E2E', color2 = '#C9A13B', home_kit = 'Maroon', away_kit = 'White',
  facebook = 'https://www.facebook.com/Butwallumbinifc/', instagram = 'https://www.instagram.com/butwallumbinifc/', x_url = 'https://x.com/blfcnepal'
where slug = 'butwal-lumbini-fc';

-- ---------- Dhangadhi FC ----------
update clubs set
  founded = 2021, city = 'Dhangadhi', ground = 'Dhangadhi Stadium', nickname = 'The Dreamers',
  about = 'Sudurpashchim''s club — two-time Nepal Super League finalists who have finished in the top two of the league table every season.',
  history = 'Founded in 2021 by Subash Shahi as Sudurpashchim Province''s franchise, Dhangadhi reached the first two Nepal Super League finals, losing 1–0 to Kathmandu Rayzrs in 2021 and 3–2 to Lalitpur City in 2023, and finished 3rd overall in 2025. In 2026 the club entered a new era under Sudurpashchim Sports Ventures. Slogan: #GoDreamers.',
  coach = 'Juan Manuel Martínez', coach_nationality = 'Spain',
  owner_name = 'Subash Shahi', owner_title = 'Founder',
  color = '#F7C600', color2 = '#1F4BA5', home_kit = 'Yellow',
  facebook = 'https://www.facebook.com/DhangadhiFC/', instagram = 'https://www.instagram.com/dhangadhifc/', x_url = 'https://x.com/DhangadhiFC',
  youtube = 'https://www.youtube.com/@DhangadhiFC', tiktok = 'https://www.tiktok.com/@dhangadhiFC'
where slug = 'dhangadhi-fc';

-- ---------- Jhapa FC ----------
update clubs set
  founded = 2011, city = 'Jhapa', nickname = 'The Elephants',
  about = 'Koshi''s club from Jhapa, with roots going back to 2011 — a Nepal Super League side since 2023 and a founding club of the Nepal Football League.',
  history = 'Jhapa made their Nepal Super League debut in 2023, finishing 5th of nine after a first win of 1–0 over Butwal Lumbini, and lost only one of six league games in 2025. Their women''s team won promotion to the ANFA Women''s League in September 2025.',
  owner_name = 'Arpan Bikram Khadka', owner_title = 'Board director',
  color = '#1F4BA5', color2 = '#FFFFFF',
  facebook = 'https://www.facebook.com/JHAPAFC/', instagram = 'https://www.instagram.com/jhapafc/'
where slug = 'jhapa-fc';

-- ---------- Birgunj Allstars FC (new club) ----------
update clubs set
  city = 'Birgunj',
  about = 'Madhesh Province''s new club from Birgunj, joining for the first season of the Nepal Football League. Slogan: #PrideOfMadhesh.',
  coach = 'Chetan Ghimire',
  color = '#111111', color2 = '#D4A017',
  instagram = 'https://www.instagram.com/birgunjallstarsfc/'
where slug = 'birgunj-allstars-fc';

-- ---------- Karnali Surkhet FC (new club) ----------
update clubs set
  city = 'Surkhet', nickname = 'The Snow Leopards',
  about = 'Karnali Province''s new club from Surkhet, joining for the first season of the Nepal Football League.',
  coach = 'Bal Gopal Shahukhala',
  owner_name = 'Aman Pratap Adhikary', owner_title = 'CEO',
  color = '#1E7B3C', color2 = '#B8BEC4', home_kit = 'Green', away_kit = 'White',
  instagram = 'https://www.instagram.com/karnalisurkhetfc/'
where slug = 'karnali-surkhet-fc';

-- ---------- Dharan Bulls FC (new club) ----------
update clubs set
  city = 'Dharan',
  about = 'Koshi Province''s new club from Dharan, joining for the first season of the Nepal Football League. Slogan: #EastIsRising.',
  color = '#1B2A4A', color2 = '#D0202E',
  instagram = 'https://www.instagram.com/dharanbullsfc/'
where slug = 'dharan-bulls-fc';

-- ---------- Backed by ----------
insert into club_sponsors (club_id, name, role, sort_order)
select c.id, v.name, 'Backed by', 0
from (values
  ('kathmandu-rayzrs-fc', 'MAW Group'),
  ('lalitpur-city-fc',    'Bhat-Bhateni Group'),
  ('fc-chitwan',          'IME Group'),
  ('pokhara-thunders-fc', 'Laxmi Group'),
  ('butwal-lumbini-fc',   'Yashoda Foods'),
  ('dhangadhi-fc',        'Sudurpashchim Sports Ventures')
) as v(slug, name)
join clubs c on c.slug = v.slug
where not exists (select 1 from club_sponsors s where s.club_id = c.id and s.name = v.name);

-- ---------- Honours (titles also come from Admin → Competitions → Champions) ----------
insert into club_honours (club_id, title, years, kind, sort_order)
select c.id, v.title, v.years, v.kind, v.ord
from (values
  ('kathmandu-rayzrs-fc', 'Nepal Super League',               '2021',       'title',     0),
  ('lalitpur-city-fc',    'Nepal Super League',               '2023, 2025', 'title',     0),
  ('dhangadhi-fc',        'Nepal Super League',               '2021, 2023', 'runner-up', 0),
  ('pokhara-thunders-fc', 'Nepal Super League',               '2025',       'runner-up', 0),
  ('butwal-lumbini-fc',   'Nepal Super League Fair Play Award','2021',       'cup',       0)
) as v(slug, title, years, kind, ord)
join clubs c on c.slug = v.slug
where not exists (select 1 from club_honours h where h.club_id = c.id and h.title = v.title and h.kind = v.kind);

-- ---------- Marquee players & captains ----------
-- These link only to players already added on the site (matched by name).
-- If a player isn't added yet, add him in Admin → Players and run this block again (or pick him in Admin → Clubs).
with picks(slug, marquee, captain) as (values
  ('kathmandu-rayzrs-fc', 'Mani Kumar Lama',     'Kuldip Karki'),
  ('lalitpur-city-fc',    'Sanish Shrestha',     'Ananta Tamang'),
  ('fc-chitwan',          'Laken Limbu',         null),
  ('pokhara-thunders-fc', 'Ayush Ghalan',        'Ayush Ghalan'),
  ('butwal-lumbini-fc',   'Gillespye Jung Karki', 'Arik Bista'),
  ('dhangadhi-fc',        null,                  'Devendra Tamang'),
  ('birgunj-allstars-fc', 'Abishek Limbu',       null),
  ('karnali-surkhet-fc',  'Sumit Shrestha',      null),
  ('dharan-bulls-fc',     'Kiran Chemjong',      null)
)
update clubs c set
  marquee_player_id = coalesce((select p.id from players p where p.club_id = c.id and p.name ilike k.marquee limit 1), c.marquee_player_id),
  captain_id        = coalesce((select p.id from players p where p.club_id = c.id and p.name ilike k.captain limit 1), c.captain_id)
from picks k
where c.slug = k.slug;
