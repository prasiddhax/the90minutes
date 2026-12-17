-- =====================================================
--  THE 90 MINUTES — UPDATE 2: live updates + image uploads
--  Run once in Supabase → SQL Editor (after the first setup script)
-- =====================================================

-- 1) Live updates: fans' pages refresh instantly when you change a score or add an event
alter publication supabase_realtime add table matches, match_events;

-- 2) Image storage for crests, player photos and article covers
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

create policy "media public read"   on storage.objects for select using (bucket_id = 'media');
create policy "media admin upload"  on storage.objects for insert to authenticated with check (bucket_id = 'media');
create policy "media admin update"  on storage.objects for update to authenticated using (bucket_id = 'media');
create policy "media admin delete"  on storage.objects for delete to authenticated using (bucket_id = 'media');

-- 3) Make sure the website can read the league table view
grant select on standings to anon, authenticated;
