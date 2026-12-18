-- Stream link and ticket link for each match
alter table matches add column if not exists stream_url text;
alter table matches add column if not exists ticket_url text;
