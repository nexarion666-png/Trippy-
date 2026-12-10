-- Activate the existing Rewards-section daily check-in button.
-- Seven-day UTC streak rewards: 100, 200, ... 700 $TRIPPY; no USDT.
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
  v_reward bigint;
  v_inserted integer;
begin
  if p_x_user_id is null or length(trim(p_x_user_id)) = 0 then
    raise exception 'User identity is required';
  end if;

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
        from public.trippy_profiles p
       where p.x_user_id = p_x_user_id;
    return;
  end if;

  if v_last = v_today - 1 then
    v_streak := least(coalesce(v_streak, 0) + 1, 7);
  else
    v_streak := 1;
  end if;

  v_reward := v_streak * 100;

  insert into public.trippy_reward_ledger
    (x_user_id, event_type, idempotency_key, amount_usdt,
     amount_trippy_tokens, status, description, processed_at)
  values
    (p_x_user_id, 'daily_checkin',
     'daily-checkin:' || p_x_user_id || ':' || v_today::text,
     0, v_reward, 'approved',
     'Daily check-in - Day ' || v_streak, now())
  on conflict (idempotency_key) do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted = 1 then
    update public.trippy_profiles
       set last_daily_checkin = v_today,
           daily_streak = v_streak,
           trippy_token_balance = trippy_token_balance + v_reward,
           updated_at = now()
     where x_user_id = p_x_user_id;
  end if;

  return query
    select (v_inserted = 1), p.daily_streak, p.usdt_balance,
           p.trippy_token_balance,
           0::numeric,
           case when v_inserted = 1 then v_reward else 0 end
      from public.trippy_profiles p
     where p.x_user_id = p_x_user_id;
end;
$$;

revoke all on function public.trippy_claim_daily_checkin(text) from public, anon, authenticated;
grant execute on function public.trippy_claim_daily_checkin(text) to service_role;
