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
