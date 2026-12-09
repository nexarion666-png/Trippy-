-- Add the one-time X reputation snapshot and estimated rewards to each Trippy profile.
alter table public.trippy_profiles
  add column if not exists x_created_at timestamptz,
  add column if not exists x_metrics jsonb not null default '{}'::jsonb,
  add column if not exists score integer not null default 0 check (score between 0 and 1000),
  add column if not exists score_breakdown jsonb not null default '{}'::jsonb,
  add column if not exists estimated_usdt numeric(12,2) not null default 0,
  add column if not exists estimated_trippy_tokens bigint not null default 0,
  add column if not exists score_calculated_at timestamptz;
