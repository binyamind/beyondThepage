create table share_clicks (
  id                  uuid primary key default gen_random_uuid(),
  generation_id       uuid not null references generations (id) on delete cascade,
  platform            text,
  user_agent          text,
  ip_hash             text,
  referrer            text,
  landing_utm_source  text,
  landing_utm_medium  text,
  created_at          timestamptz not null default now()
);

create index on share_clicks (generation_id);
create index on share_clicks (platform);
create index on share_clicks (created_at);
