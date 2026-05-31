create extension if not exists "pgcrypto";

create table universes (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  display_name text not null,
  description  text,
  is_active    boolean not null default true,
  metadata     jsonb not null default '{}',
  created_at   timestamptz not null default now()
);

create index on universes (slug) where is_active = true;
