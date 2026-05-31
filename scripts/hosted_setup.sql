-- ===== supabase/migrations/001_universes.sql =====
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

-- ===== supabase/migrations/002_universe_outcomes.sql =====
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

-- ===== supabase/migrations/003_pre_configured_prompts.sql =====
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

-- ===== supabase/migrations/004_anonymous_sessions.sql =====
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

-- ===== supabase/migrations/005_payments.sql =====
create table payments (
  id                  uuid primary key default gen_random_uuid(),
  session_id          uuid not null references anonymous_sessions (id),
  provider            text not null,
  provider_payment_id text not null unique,
  status              text not null default 'pending',
  amount_cents        integer not null,
  currency            text not null default 'usd',
  provider_metadata   jsonb not null default '{}',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint payments_status_check check (status in ('pending', 'succeeded', 'failed', 'refunded'))
);

create index on payments (session_id);
create index on payments (provider_payment_id);
create index on payments (status);

-- ===== supabase/migrations/006_generations.sql =====
create table generations (
  id                  uuid primary key default gen_random_uuid(),
  session_id          uuid not null references anonymous_sessions (id),
  payment_id          uuid references payments (id),
  universe_id         uuid not null references universes (id),
  prompt_id           uuid references pre_configured_prompts (id),
  outcome_id          uuid references universe_outcomes (id),
  share_token         text not null unique,
  custom_twist        text,
  final_prompt_sent   text,
  ai_provider         text,
  ai_model_version    text,
  story_full          text,
  story_summary       text,
  prompt_tokens       integer,
  completion_tokens   integer,
  latency_ms          integer,
  status              text not null default 'pending',
  ai_raw_response     jsonb,
  created_at          timestamptz not null default now(),
  completed_at        timestamptz,
  constraint generations_status_check check (status in ('pending', 'processing', 'completed', 'failed'))
);

create index on generations (share_token);
create index on generations (session_id);
create index on generations (payment_id);
create index on generations (prompt_id);
create index on generations (universe_id);
create index on generations (status);

-- ===== supabase/migrations/007_share_events.sql =====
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

-- ===== supabase/migrations/008_share_clicks.sql =====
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

-- ===== supabase/migrations/009_rls_policies.sql =====
-- Enable RLS on all tables
alter table universes enable row level security;
alter table universe_outcomes enable row level security;
alter table pre_configured_prompts enable row level security;
alter table anonymous_sessions enable row level security;
alter table payments enable row level security;
alter table generations enable row level security;
alter table share_events enable row level security;
alter table share_clicks enable row level security;

-- universes: public read for active universes
create policy "Public can read active universes"
  on universes for select
  using (is_active = true);

-- universe_outcomes: public read
create policy "Public can read universe outcomes"
  on universe_outcomes for select
  using (true);

-- pre_configured_prompts: public read for active prompts
create policy "Public can read active prompts"
  on pre_configured_prompts for select
  using (is_active = true);

-- anonymous_sessions: users can read their own session
create policy "Users can read own session"
  on anonymous_sessions for select
  using (supabase_user_id = auth.uid());

-- payments: users can read their own payments via session
create policy "Users can read own payments"
  on payments for select
  using (
    session_id in (
      select id from anonymous_sessions where supabase_user_id = auth.uid()
    )
  );

-- generations: users can read their own generations
create policy "Users can read own generations"
  on generations for select
  using (
    session_id in (
      select id from anonymous_sessions where supabase_user_id = auth.uid()
    )
  );

-- generations: public can read completed generations by share_token (for share page)
create policy "Public can read completed generations by share token"
  on generations for select
  using (status = 'completed');

-- share_events: no direct client access (service role only)
-- share_clicks: no direct client access (service role only)

-- ===== supabase/migrations/010_triggers.sql =====
-- Reusable set_updated_at function
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Trigger: payments.updated_at
create trigger payments_set_updated_at
  before update on payments
  for each row
  execute function set_updated_at();

-- Trigger: pre_configured_prompts.updated_at
create trigger pre_configured_prompts_set_updated_at
  before update on pre_configured_prompts
  for each row
  execute function set_updated_at();

-- Trigger: update anonymous_sessions.last_seen_at on payment insert
create or replace function update_session_last_seen()
returns trigger
language plpgsql
security definer
as $$
begin
  update anonymous_sessions
  set last_seen_at = now()
  where id = new.session_id;
  return new;
end;
$$;

create trigger generations_update_session_last_seen
  after insert on generations
  for each row
  execute function update_session_last_seen();

-- ===== supabase/migrations/011_generations_chapter_title.sql =====
alter table generations add column chapter_title text;

-- ===== supabase/migrations/012_story_ratings.sql =====
-- Story ratings table: tracks likes (one per session per story)
create table story_ratings (
  id uuid primary key default gen_random_uuid(),
  generation_id uuid not null references generations(id) on delete cascade,
  session_id uuid not null references anonymous_sessions(id) on delete cascade,
  created_at timestamptz not null default now(),
  
  -- Each session can only like a story once
  unique(generation_id, session_id)
);

-- Index for counting likes per story
create index idx_story_ratings_generation on story_ratings(generation_id);

-- Index for looking up a user's likes
create index idx_story_ratings_session on story_ratings(session_id);

-- Add like_count to generations for fast leaderboard queries
alter table generations add column like_count int not null default 0;

-- Index for leaderboard sorting
create index idx_generations_like_count on generations(like_count desc) where status = 'completed';

-- Trigger to update like_count when ratings change
create or replace function update_generation_like_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    update generations set like_count = like_count + 1 where id = NEW.generation_id;
    return NEW;
  elsif TG_OP = 'DELETE' then
    update generations set like_count = like_count - 1 where id = OLD.generation_id;
    return OLD;
  end if;
  return null;
end;
$$ language plpgsql;

create trigger trg_story_ratings_count
after insert or delete on story_ratings
for each row execute function update_generation_like_count();

-- RLS policies
alter table story_ratings enable row level security;

-- Anyone can read ratings (needed to show like counts)
create policy "Anyone can view ratings"
  on story_ratings for select
  using (true);

-- Service role handles inserts/deletes (API routes validate ownership)

-- ===== supabase/migrations/013_session_display_name.sql =====
-- Add display name to sessions for story attribution
alter table anonymous_sessions add column display_name text;

-- Add creator display name directly to generations for denormalized access
alter table generations add column creator_name text;

-- ===== seed.sql =====
-- ============================================================
-- Seed: Harry Potter Universe
-- ============================================================

-- Universe
insert into universes (id, slug, display_name, description, is_active, metadata)
values (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'harry-potter',
  'Harry Potter',
  'The wizarding world of Harry Potter — discover your Hogwarts house and continue the story.',
  true,
  '{"theme": "magic", "setting": "Hogwarts", "era": "post-Battle of Hogwarts"}'
);

-- Houses (universe_outcomes)
insert into universe_outcomes (universe_id, outcome_key, display_name, description, color_hex, sort_order)
values
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'gryffindor',
    'Gryffindor',
    'Brave, daring, and chivalrous. The house of courage and nerve.',
    '#740001',
    1
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'hufflepuff',
    'Hufflepuff',
    'Loyal, patient, and fair. The house of dedication and hard work.',
    '#FFD800',
    2
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'ravenclaw',
    'Ravenclaw',
    'Wise, creative, and sharp-minded. The house of wit and learning.',
    '#0E1A40',
    3
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'slytherin',
    'Slytherin',
    'Ambitious, cunning, and resourceful. The house of determination and self-preservation.',
    '#1A472A',
    4
  );

-- Pre-configured prompts
insert into pre_configured_prompts (universe_id, title, body, is_active, sort_order)
values
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'The Lost Chamber',
    'You discover a hidden chamber beneath the Hogwarts library that no one knew existed. Inside, you find a peculiar enchanted object and a message from a long-forgotten witch or wizard.',
    true,
    1
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Owl Post Surprise',
    'An owl arrives at Hogwarts with an urgent letter addressed to you — but the sender is someone who supposedly died decades ago. The letter contains a single clue that changes everything.',
    true,
    2
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'The Forbidden Tournament',
    'Your name is drawn from the Goblet of Fire for a secret, unofficial tournament that even Dumbledore doesn''t know about. The first task takes place at midnight.',
    true,
    3
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Mirror of Erised Revisited',
    'You stumble upon the Mirror of Erised in a disused classroom. But this time, the reflection shows not your deepest desire — it shows your greatest fear, and it begins to move.',
    true,
    4
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'The Unforgivable Garden',
    'Deep in the Forbidden Forest lies a clearing where magical plants grow that are neither listed in Herbology textbooks nor forbidden by Hogwarts rules. You''re the first student to find it.',
    true,
    5
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Ministry Internship Gone Wrong',
    'Your summer internship at the Ministry of Magic takes an unexpected turn when you accidentally overhear a classified conversation that puts you in the middle of a brewing magical conspiracy.',
    true,
    6
  );
