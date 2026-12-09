-- Fix PL/pgSQL ambiguity between the RETURNS TABLE output variable
-- usdt_balance and the trippy_profiles.usdt_balance column.
create or replace function public.trippy_confirm_onboarding(p_x_user_id text)
returns table (
  completed boolean,
  credited_usdt numeric,
  credited_tokens bigint,
  usdt_balance numeric,
  token_balance bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_usdt numeric(18,6);
  v_tokens bigint;
  v_inserted integer;
begin
  select count(*)
    into v_count
    from public.trippy_onboarding_progress
   where x_user_id = p_x_user_id
     and task_key in ('follow_x','repost_post','like_post','comment_post','join_telegram');

  if v_count <> 5 then
    raise exception 'Complete all five onboarding tasks first';
  end if;

  select coalesce(profile.estimated_usdt, 0),
         coalesce(profile.estimated_trippy_tokens, 0)
    into v_usdt, v_tokens
    from public.trippy_profiles as profile
   where profile.x_user_id = p_x_user_id
   for update;

  if not found then
    raise exception 'Trippy profile not found';
  end if;

  if v_usdt > 0 or v_tokens > 0 then
    insert into public.trippy_reward_ledger
      (x_user_id, event_type, idempotency_key, amount_usdt,
       amount_trippy_tokens, status, description, processed_at)
    values
      (p_x_user_id, 'claim', 'x-snapshot:' || p_x_user_id, v_usdt,
       v_tokens, 'approved', 'Initial X reputation snapshot reward', now())
    on conflict (idempotency_key) do nothing;

    get diagnostics v_inserted = row_count;
  else
    v_inserted := 1;
  end if;

  if v_inserted = 1 then
    update public.trippy_profiles as profile
       set usdt_balance = profile.usdt_balance + v_usdt,
           trippy_token_balance = profile.trippy_token_balance + v_tokens,
           onboarding_completed_at = now(),
           updated_at = now()
     where profile.x_user_id = p_x_user_id;
  else
    update public.trippy_profiles as profile
       set onboarding_completed_at = coalesce(profile.onboarding_completed_at, now())
     where profile.x_user_id = p_x_user_id;

    v_usdt := 0;
    v_tokens := 0;
  end if;

  return query
    select true, v_usdt, v_tokens, profile.usdt_balance, profile.trippy_token_balance
      from public.trippy_profiles as profile
     where profile.x_user_id = p_x_user_id;
end;
$$;

revoke all on function public.trippy_confirm_onboarding(text) from public, anon, authenticated;
grant execute on function public.trippy_confirm_onboarding(text) to service_role;
