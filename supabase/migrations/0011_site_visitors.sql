-- 0011: A first-party visitor counter for the site header.
--
-- Each browser keeps a random id in localStorage and sends it with a
-- heartbeat. The server stores only an HMAC of that id, never an IP, so the
-- table holds no personal data. Total = distinct browsers ever seen,
-- live = browsers with a heartbeat in the last 75 seconds.

create table if not exists app.site_visitors (
  visitor_hash text primary key check (length(visitor_hash) = 64),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists site_visitors_last_seen on app.site_visitors(last_seen desc);
alter table app.site_visitors enable row level security;
