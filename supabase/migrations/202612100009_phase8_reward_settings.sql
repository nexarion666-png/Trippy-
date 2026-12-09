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
