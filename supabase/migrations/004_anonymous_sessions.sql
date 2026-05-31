create table anonymous_sessions (
  id              uuid primary key default gen_random_uuid(),
  supabase_user_id uuid references auth.users (id) on delete set null,
  user_agent      text,
  ip_hash         text,
  referrer        text,
  first_seen_at   timestamptz not null default now(),
  last_seen_at    timestamptz not null default now()
);

create index on anonymous_sessions (supabase_user_id);
