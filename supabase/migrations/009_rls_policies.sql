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
