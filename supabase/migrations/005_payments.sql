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
