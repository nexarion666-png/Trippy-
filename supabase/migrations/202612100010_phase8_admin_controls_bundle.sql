-- Trippy Phase 8 complete admin controls bundle.
-- Safe to run once in Supabase SQL Editor; the individual migrations remain in the repository.

-- Phase 8.1: audited balance adjustments and account suspension controls.
alter table public.trippy_profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;

create index if not exists trippy_profiles_suspended_idx
  on public.trippy_profiles (is_suspended, created_at desc);

create or replace function public.trippy_admin_adjust_balance(
  p_target_x_user_id text,
  p_usdt_delta numeric,
  p_token_delta bigint,
  p_reason text,
  p_idempotency_key text
)
returns table (
  new_usdt_balance numeric,
  new_token_balance bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.trippy_profiles%rowtype;
begin
  if p_target_x_user_id is null or length(trim(p_target_x_user_id)) = 0 then
    raise exception 'Target user is required';
  end if;
  if coalesce(p_usdt_delta, 0) = 0 and coalesce(p_token_delta, 0) = 0 then
    raise exception 'Enter a non-zero balance adjustment';
  end if;
  if p_reason is null or length(trim(p_reason)) < 5 or length(p_reason) > 500 then
    raise exception 'A reason between 5 and 500 characters is required';
  end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 16 then
    raise exception 'Invalid adjustment reference';
  end if;

  select * into v_profile
    from public.trippy_profiles
   where x_user_id = p_target_x_user_id
   for update;
  if not found then raise exception 'Target user not found'; end if;

  if v_profile.usdt_balance + coalesce(p_usdt_delta, 0) < 0
     or v_profile.trippy_token_balance + coalesce(p_token_delta, 0) < 0 then
    raise exception 'Adjustment would make a balance negative';
  end if;

  insert into public.trippy_reward_ledger
    (x_user_id, event_type, idempotency_key, amount_usdt,
     amount_trippy_tokens, status, description, processed_at)
  values
    (p_target_x_user_id, 'admin_adjustment', p_idempotency_key,
     abs(coalesce(p_usdt_delta, 0)), abs(coalesce(p_token_delta, 0)),
     'approved',
     'ADMIN ' ||
       case when p_usdt_delta < 0 or p_token_delta < 0 then 'DEBIT' else 'CREDIT' end ||
       ': ' || trim(p_reason),
     now());

  update public.trippy_profiles
     set usdt_balance = usdt_balance + coalesce(p_usdt_delta, 0),
         trippy_token_balance = trippy_token_balance + coalesce(p_token_delta, 0),
         updated_at = now()
   where x_user_id = p_target_x_user_id
   returning usdt_balance, trippy_token_balance
     into new_usdt_balance, new_token_balance;

  return next;
end;
$$;

revoke all on function public.trippy_admin_adjust_balance(text,numeric,bigint,text,text) from public, anon, authenticated;
grant execute on function public.trippy_admin_adjust_balance(text,numeric,bigint,text,text) to service_role;


-- Phase 8.2: secure, atomic quest review and reward processing.
create or replace function public.trippy_admin_review_quest(
  p_user_quest_id uuid,
  p_decision text,
  p_admin_x_user_id text,
  p_reason text
)
returns table (
  result_status text,
  credited_usdt numeric,
  credited_trippy_tokens bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_submission public.trippy_user_quests%rowtype;
  v_quest public.trippy_quests%rowtype;
  v_inserted integer := 0;
begin
  if p_decision not in ('approve', 'reject') then
    raise exception 'Invalid quest review decision';
  end if;
  if p_admin_x_user_id is null or length(trim(p_admin_x_user_id)) = 0 then
    raise exception 'Admin identity is required';
  end if;
  if p_reason is null or length(trim(p_reason)) < 3 or length(p_reason) > 500 then
    raise exception 'A review note between 3 and 500 characters is required';
  end if;

  select * into v_submission
    from public.trippy_user_quests
   where id = p_user_quest_id
   for update;
  if not found then raise exception 'Quest submission not found'; end if;
  if v_submission.status <> 'submitted' then
    raise exception 'This quest submission has already been reviewed';
  end if;

  if p_decision = 'reject' then
    update public.trippy_user_quests
       set status = 'rejected',
           reviewed_at = now(),
           reviewed_by = p_admin_x_user_id,
           updated_at = now()
     where id = p_user_quest_id;
    return query select 'rejected'::text, 0::numeric, 0::bigint;
    return;
  end if;

  select * into v_quest
    from public.trippy_quests
   where id = v_submission.quest_id;
  if not found then raise exception 'Quest definition not found'; end if;

  if coalesce(v_quest.reward_usdt, 0) > 0
     or coalesce(v_quest.reward_trippy_tokens, 0) > 0 then
    insert into public.trippy_reward_ledger
      (x_user_id, quest_id, event_type, idempotency_key, amount_usdt,
       amount_trippy_tokens, status, description, processed_at)
    values
      (v_submission.x_user_id, v_quest.id, 'quest_reward',
       'quest-review:' || v_submission.id::text,
       v_quest.reward_usdt, v_quest.reward_trippy_tokens,
       'approved', 'Quest reward: ' || v_quest.title || ' — ' || trim(p_reason), now())
    on conflict (idempotency_key) do nothing;
    get diagnostics v_inserted = row_count;

    if v_inserted = 1 then
      update public.trippy_profiles
         set usdt_balance = usdt_balance + v_quest.reward_usdt,
             trippy_token_balance = trippy_token_balance + v_quest.reward_trippy_tokens,
             updated_at = now()
       where x_user_id = v_submission.x_user_id;
    end if;
  end if;

  update public.trippy_user_quests
     set status = case
           when coalesce(v_quest.reward_usdt, 0) > 0 or coalesce(v_quest.reward_trippy_tokens, 0) > 0
             then 'claimed'
           else 'approved'
         end,
         reviewed_at = now(),
         reviewed_by = p_admin_x_user_id,
         updated_at = now()
   where id = p_user_quest_id;

  return query
    select case
             when coalesce(v_quest.reward_usdt, 0) > 0 or coalesce(v_quest.reward_trippy_tokens, 0) > 0
               then 'claimed' else 'approved' end,
           case when v_inserted = 1 then v_quest.reward_usdt else 0 end,
           case when v_inserted = 1 then v_quest.reward_trippy_tokens else 0 end;
end;
$$;

revoke all on function public.trippy_admin_review_quest(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.trippy_admin_review_quest(uuid,text,text,text) to service_role;


-- Phase 8.3: transactional reward configuration for check-ins and referrals.
create or replace function public.trippy_admin_update_reward_settings(
  p_daily_usdt numeric,
  p_daily_tokens bigint,
  p_referral_usdt numeric,
  p_referral_tokens bigint
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(p_daily_usdt, -1) < 0 or coalesce(p_referral_usdt, -1) < 0
     or coalesce(p_daily_tokens, -1) < 0 or coalesce(p_referral_tokens, -1) < 0
     or p_daily_usdt > 1000000 or p_referral_usdt > 1000000
     or p_daily_tokens > 1000000000000 or p_referral_tokens > 1000000000000 then
    raise exception 'Reward settings are outside allowed limits';
  end if;

  update public.trippy_reward_settings
     set daily_checkin_usdt = p_daily_usdt,
         daily_checkin_trippy_tokens = p_daily_tokens,
         updated_at = now()
   where id = true;

  update public.trippy_referral_settings
     set reward_usdt = p_referral_usdt,
         reward_trippy_tokens = p_referral_tokens,
         updated_at = now()
   where id = true;
end;
$$;

revoke all on function public.trippy_admin_update_reward_settings(numeric,bigint,numeric,bigint) from public, anon, authenticated;
grant execute on function public.trippy_admin_update_reward_settings(numeric,bigint,numeric,bigint) to service_role;
