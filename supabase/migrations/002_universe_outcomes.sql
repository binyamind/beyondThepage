create table universe_outcomes (
  id           uuid primary key default gen_random_uuid(),
  universe_id  uuid not null references universes (id) on delete cascade,
  outcome_key  text not null,
  display_name text not null,
  description  text,
  color_hex    text,
  icon_url     text,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  unique (universe_id, outcome_key)
);

create index on universe_outcomes (universe_id, sort_order);
