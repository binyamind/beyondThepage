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
