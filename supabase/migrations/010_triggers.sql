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
