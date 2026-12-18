-- 0012: Live viewers are counted per open tab, on every page.
--
-- Each tab (public pages, live auction rooms, projector, team console and
-- admin) sends a heartbeat with a random id that lives only in that tab's
-- memory, so two tabs on one device count as two. Only an HMAC of the id is
-- stored. Rows older than a day are pruned by the app.

create table if not exists app.site_presence (
  tab_hash text primary key check (length(tab_hash) = 64),
  last_seen timestamptz not null default now()
);
create index if not exists site_presence_last_seen on app.site_presence(last_seen desc);
alter table app.site_presence enable row level security;
