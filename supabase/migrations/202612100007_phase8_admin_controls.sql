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
