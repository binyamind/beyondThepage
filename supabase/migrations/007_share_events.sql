create table share_events (
  id            uuid primary key default gen_random_uuid(),
  generation_id uuid not null references generations (id) on delete cascade,
  platform      text,
  user_agent    text,
  ip_hash       text,
  created_at    timestamptz not null default now()
);

create index on share_events (generation_id);
create index on share_events (platform);
create index on share_events (created_at);
