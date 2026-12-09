-- Phase 7: referral tracking, qualification, leaderboard data, and idempotent rewards.
-- Referral payouts remain disabled (zero) until Trippy configures funded reward amounts.

alter table public.trippy_profiles
  add column if not exists referral_code text,
  add column if not exists referred_by_x_user_id text;

update public.trippy_profiles
   set referral_code = upper(substr(md5(x_user_id), 1, 10))
 where referral_code is null;

create unique index if not exists trippy_profiles_referral_code_uidx
  on public.trippy_profiles (referral_code);

-- Make constraint creation safe if this migration was partially applied earlier.
do $block$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'trippy_profiles_referred_by_fk'
       and conrelid = 'public.trippy_profiles'::regclass
  ) then
    alter table public.trippy_profiles
      add constraint trippy_profiles_referred_by_fk
      foreign key (referred_by_x_user_id)
      references public.trippy_profiles(x_user_id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint
     where conname = 'trippy_profiles_no_self_referral'
       and conrelid = 'public.trippy_profiles'::regclass
  ) then
    alter table public.trippy_profiles
      add constraint trippy_profiles_no_self_referral
      check (referred_by_x_user_id is null or referred_by_x_user_id <> x_user_id);
  end if;
end;
$block$;

create or replace function public.trippy_generate_referral_code()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.referral_code is null or length(trim(new.referral_code)) = 0 then
    new.referral_code := upper(substr(md5(new.x_user_id), 1, 10));
  end if;
  return new;
end;
$$;

drop trigger if exists trippy_profiles_referral_code on public.trippy_profiles;
create trigger trippy_profiles_referral_code
before insert on public.trippy_profiles
for each row execute procedure public.trippy_generate_referral_code();

create table if not exists public.trippy_referral_settings (
  id boolean primary key default true check (id),
  reward_usdt numeric(18,6) not null default 0 check (reward_usdt >= 0),
  reward_trippy_tokens bigint not null default 0 check (reward_trippy_tokens >= 0),
  updated_at timestamptz not null default now()
);
insert into public.trippy_referral_settings (id) values (true)
on conflict (id) do nothing;

-- Initial referral reward: 500 TRIPPY tokens per qualified referral.
-- Preserve any non-zero reward amounts already configured by an administrator.
update public.trippy_referral_settings
   set reward_trippy_tokens = 500,
       updated_at = now()
 where id = true
   and reward_usdt = 0
   and reward_trippy_tokens = 0;

create table if not exists public.trippy_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_x_user_id text not null references public.trippy_profiles(x_user_id) on delete restrict,
  referred_x_user_id text not null unique references public.trippy_profiles(x_user_id) on delete restrict,
  status text not null default 'qualified' check (status in ('qualified','rewarded')),
  qualified_at timestamptz not null default now(),
  rewarded_at timestamptz,
  reward_usdt numeric(18,6) not null default 0 check (reward_usdt >= 0),
  reward_trippy_tokens bigint not null default 0 check (reward_trippy_tokens >= 0),
  check (referrer_x_user_id <> referred_x_user_id)
);
create index if not exists trippy_referrals_referrer_status_idx
  on public.trippy_referrals (referrer_x_user_id, status, qualified_at desc);
create index if not exists trippy_referrals_qualified_idx
  on public.trippy_referrals (qualified_at desc);

alter table public.trippy_referral_settings enable row level security;
alter table public.trippy_referrals enable row level security;
revoke all on public.trippy_referral_settings, public.trippy_referrals from anon, authenticated;
grant all on public.trippy_referral_settings, public.trippy_referrals to service_role;

-- Add the referral event to the existing auditable reward ledger.
alter table public.trippy_reward_ledger
  drop constraint if exists trippy_reward_ledger_event_type_check;
alter table public.trippy_reward_ledger
  add constraint trippy_reward_ledger_event_type_check
  check (event_type in ('daily_checkin','quest_reward','admin_adjustment','claim','referral_reward'));

create or replace function public.trippy_process_referral(p_referred_x_user_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_referrer text;
  v_status text;
  v_usdt numeric(18,6);
  v_tokens bigint;
  v_inserted integer;
begin
  select p.referred_by_x_user_id
    into v_referrer
    from public.trippy_profiles p
   where p.x_user_id = p_referred_x_user_id
     and p.onboarding_completed_at is not null
   for update;

  if not found or v_referrer is null or v_referrer = p_referred_x_user_id then
    return;
  end if;

  insert into public.trippy_referrals (referrer_x_user_id, referred_x_user_id)
  values (v_referrer, p_referred_x_user_id)
  on conflict (referred_x_user_id) do nothing;

  select r.status into v_status
    from public.trippy_referrals r
   where r.referred_x_user_id = p_referred_x_user_id
   for update;

  if v_status = 'rewarded' then return; end if;

  select s.reward_usdt, s.reward_trippy_tokens
    into v_usdt, v_tokens
    from public.trippy_referral_settings s
   where s.id = true;

  v_usdt := coalesce(v_usdt, 0);
  v_tokens := coalesce(v_tokens, 0);
  if v_usdt = 0 and v_tokens = 0 then return; end if;

  insert into public.trippy_reward_ledger
    (x_user_id, event_type, idempotency_key, amount_usdt,
     amount_trippy_tokens, status, description, processed_at)
  values
    (v_referrer, 'referral_reward', 'referral:' || p_referred_x_user_id,
     v_usdt, v_tokens, 'approved',
     'Successful referral: ' || p_referred_x_user_id, now())
  on conflict (idempotency_key) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 1 then
    update public.trippy_profiles
       set usdt_balance = usdt_balance + v_usdt,
           trippy_token_balance = trippy_token_balance + v_tokens,
           updated_at = now()
     where x_user_id = v_referrer;
  end if;

  update public.trippy_referrals
     set status = 'rewarded',
         reward_usdt = v_usdt,
         reward_trippy_tokens = v_tokens,
         rewarded_at = coalesce(rewarded_at, now())
   where referred_x_user_id = p_referred_x_user_id;
end;
$$;

revoke all on function public.trippy_process_referral(text) from public, anon, authenticated;
grant execute on function public.trippy_process_referral(text) to service_role;

create or replace function public.trippy_onboarding_referral_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.onboarding_completed_at is null and new.onboarding_completed_at is not null then
    perform public.trippy_process_referral(new.x_user_id);
  end if;
  return new;
end;
$$;

drop trigger if exists trippy_profile_onboarding_referral on public.trippy_profiles;
create trigger trippy_profile_onboarding_referral
after update of onboarding_completed_at on public.trippy_profiles
for each row execute procedure public.trippy_onboarding_referral_trigger();

-- When reward amounts are configured later, process referrals that already qualified.
create or replace function public.trippy_apply_referral_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_referred record;
begin
  if (new.reward_usdt, new.reward_trippy_tokens)
     is distinct from
     (old.reward_usdt, old.reward_trippy_tokens)
     and (coalesce(new.reward_usdt, 0) > 0 or coalesce(new.reward_trippy_tokens, 0) > 0) then
    for v_referred in
      select r.referred_x_user_id
        from public.trippy_referrals r
       where r.status = 'qualified'
    loop
      perform public.trippy_process_referral(v_referred.referred_x_user_id);
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists trippy_referral_settings_apply on public.trippy_referral_settings;
create trigger trippy_referral_settings_apply
after update of reward_usdt, reward_trippy_tokens on public.trippy_referral_settings
for each row execute procedure public.trippy_apply_referral_settings();

revoke all on function public.trippy_apply_referral_settings() from public, anon, authenticated;
grant execute on function public.trippy_apply_referral_settings() to service_role;
