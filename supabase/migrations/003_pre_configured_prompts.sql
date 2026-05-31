create table pre_configured_prompts (
  id           uuid primary key default gen_random_uuid(),
  universe_id  uuid not null references universes (id) on delete cascade,
  title        text not null,
  body         text not null,
  is_active    boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index on pre_configured_prompts (universe_id, sort_order) where is_active = true;
