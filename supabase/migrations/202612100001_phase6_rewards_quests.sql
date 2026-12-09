-- Phase 6: reward balances, quest catalogue, check-in streaks, and an auditable reward ledger.
-- Reward amounts are configuration, not promises. Daily check-in defaults to zero until Trippy funds/configures it.

alter table public.trippy_profiles
  add column if not exists usdt_balance numeric(18, 6) not null default 0 check (usdt_balance >= 0),
  add column if not exists trippy_token_balance bigint not null default 0 check (trippy_token_balance >= 0),
  add column if not exists daily_streak integer not null default 0 check (daily_streak >= 0),
  add column if not exists last_daily_checkin date;

create table if not exists public.trippy_reward_settings (
  id boolean primary key default true check (id),
  daily_checkin_usdt numeric(18, 6) not null default 0 check (daily_checkin_usdt >= 0),
  daily_checkin_trippy_tokens bigint not null default 0 check (daily_checkin_trippy_tokens >= 0),
  updated_at timestamptz not null default now()
);

insert into public.trippy_reward_settings (id)
values (true)
on conflict (id) do nothing;

create table if not exists public.trippy_quests (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  reward_usdt numeric(18, 6) not null default 0 check (reward_usdt >= 0),
  reward_trippy_tokens bigint not null default 0 check (reward_trippy_tokens >= 0),
  verification_type text not null default 'manual'
    check (verification_type in ('manual', 'admin', 'system')),
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.trippy_user_quests (
  id uuid primary key default gen_random_uuid(),
  x_user_id text not null references public.trippy_profiles(x_user_id) on delete cascade,
  quest_id uuid not null references public.trippy_quests(id) on delete cascade,
  status text not null default 'available'
    check (status in ('available', 'submitted', 'approved', 'rejected', 'claimed')),
  proof_url text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (x_user_id, quest_id)
);

create table if not exists public.trippy_reward_ledger (
  id uuid primary key default gen_random_uuid(),
  x_user_id text not null references public.trippy_profiles(x_user_id) on delete restrict,
  quest_id uuid references public.trippy_quests(id) on delete set null,
  event_type text not null
    check (event_type in ('daily_checkin', 'quest_reward', 'admin_adjustment', 'claim')),
  idempotency_key text not null unique,
  amount_usdt numeric(18, 6) not null default 0 check (amount_usdt >= 0),
  amount_trippy_tokens bigint not null default 0 check (amount_trippy_tokens >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'paid', 'rejected')),
  description text not null,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  check (amount_usdt > 0 or amount_trippy_tokens > 0)
);

create index if not exists trippy_user_quests_user_status_idx
  on public.trippy_user_quests (x_user_id, status);
create index if not exists trippy_reward_ledger_user_created_idx
  on public.trippy_reward_ledger (x_user_id, created_at desc);
create index if not exists trippy_quests_active_idx
  on public.trippy_quests (is_active, starts_at, ends_at);

alter table public.trippy_reward_settings enable row level security;
alter table public.trippy_quests enable row level security;
alter table public.trippy_user_quests enable row level security;
alter table public.trippy_reward_ledger enable row level security;

revoke all on public.trippy_reward_settings, public.trippy_quests,
  public.trippy_user_quests, public.trippy_reward_ledger from anon, authenticated;
grant all on public.trippy_reward_settings, public.trippy_quests,
  public.trippy_user_quests, public.trippy_reward_ledger to service_role;

-- Atomic daily check-in. The unique ledger key prevents duplicate awards on retries.
create or replace function public.trippy_claim_daily_checkin(p_x_user_id text)
returns table (
  claimed boolean,
  current_streak integer,
  balance_usdt numeric,
  balance_trippy_tokens bigint,
  reward_usdt numeric,
  reward_trippy_tokens bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_last date;
  v_streak integer;
  v_usdt numeric(18, 6);
  v_tokens bigint;
  v_inserted integer;
begin
  select last_daily_checkin, daily_streak
    into v_last, v_streak
    from public.trippy_profiles
    where x_user_id = p_x_user_id
    for update;

  if not found then
    raise exception 'Trippy profile not found';
  end if;

  if v_last = v_today then
    return query
      select false, p.daily_streak, p.usdt_balance, p.trippy_token_balance,
             0::numeric, 0::bigint
      from public.trippy_profiles p where p.x_user_id = p_x_user_id;
    return;
  end if;

  select daily_checkin_usdt, daily_checkin_trippy_tokens
    into v_usdt, v_tokens
    from public.trippy_reward_settings where id = true;

  if coalesce(v_usdt, 0) = 0 and coalesce(v_tokens, 0) = 0 then
    raise exception 'Daily check-in rewards are not configured yet';
  end if;

  if v_last = v_today - 1 then
    v_streak := coalesce(v_streak, 0) + 1;
  else
    v_streak := 1;
  end if;

  insert into public.trippy_reward_ledger
    (x_user_id, event_type, idempotency_key, amount_usdt,
     amount_trippy_tokens, status, description, processed_at)
  values
    (p_x_user_id, 'daily_checkin', 'daily-checkin:' || p_x_user_id || ':' || v_today::text,
     v_usdt, v_tokens, 'approved', 'Daily check-in', now())
  on conflict (idempotency_key) do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted = 1 then
    update public.trippy_profiles
      set last_daily_checkin = v_today,
          daily_streak = v_streak,
          usdt_balance = usdt_balance + v_usdt,
          trippy_token_balance = trippy_token_balance + v_tokens,
          updated_at = now()
      where x_user_id = p_x_user_id;
  end if;

  return query
    select (v_inserted = 1), p.daily_streak, p.usdt_balance,
           p.trippy_token_balance, case when v_inserted = 1 then v_usdt else 0 end,
           case when v_inserted = 1 then v_tokens else 0 end
    from public.trippy_profiles p where p.x_user_id = p_x_user_id;
end;
$$;

revoke all on function public.trippy_claim_daily_checkin(text) from public, anon, authenticated;
grant execute on function public.trippy_claim_daily_checkin(text) to service_role;

-- Seed starter quest definitions as inactive until their reward values and verification are configured.
insert into public.trippy_quests (slug, title, description, verification_type, is_active)
values
  ('follow-trippy-on-x', 'Follow Trippy on X', 'Follow the official Trippy account on X and submit your profile for review.', 'manual', false),
  ('repost-launch-post', 'Repost the launch post', 'Repost the official Trippy launch post and submit the post link for review.', 'manual', false),
  ('join-community', 'Join the Trippy community', 'Join the official Trippy community and submit the requested proof for review.', 'manual', false)
on conflict (slug) do nothing;
