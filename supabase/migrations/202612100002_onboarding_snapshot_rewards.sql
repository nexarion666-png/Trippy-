-- Trippy onboarding: self-confirmed tasks and one-time snapshot reward credit.
alter table public.trippy_profiles
  add column if not exists onboarding_completed_at timestamptz;

create table if not exists public.trippy_onboarding_progress (
  x_user_id text not null references public.trippy_profiles(x_user_id) on delete cascade,
  task_key text not null check (task_key in ('follow_x','repost_post','like_post','comment_post','join_telegram')),
  completed_at timestamptz not null default now(),
  primary key (x_user_id, task_key)
);
alter table public.trippy_onboarding_progress enable row level security;
revoke all on public.trippy_onboarding_progress from anon, authenticated;
grant all on public.trippy_onboarding_progress to service_role;

create or replace function public.trippy_confirm_onboarding(p_x_user_id text)
returns table (completed boolean, credited_usdt numeric, credited_tokens bigint, usdt_balance numeric, token_balance bigint)
language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
  v_usdt numeric(18,6);
  v_tokens bigint;
  v_inserted integer;
begin
  select count(*) into v_count
    from public.trippy_onboarding_progress
    where x_user_id = p_x_user_id
      and task_key in ('follow_x','repost_post','like_post','comment_post','join_telegram');
  if v_count <> 5 then
    raise exception 'Complete all five onboarding tasks first';
  end if;

  select coalesce(estimated_usdt,0), coalesce(estimated_trippy_tokens,0)
    into v_usdt, v_tokens
    from public.trippy_profiles where x_user_id = p_x_user_id for update;
  if not found then raise exception 'Trippy profile not found'; end if;

  if v_usdt > 0 or v_tokens > 0 then
    insert into public.trippy_reward_ledger
      (x_user_id,event_type,idempotency_key,amount_usdt,amount_trippy_tokens,status,description,processed_at)
    values
      (p_x_user_id,'claim','x-snapshot:' || p_x_user_id,v_usdt,v_tokens,'approved',
       'Initial X reputation snapshot reward',now())
    on conflict (idempotency_key) do nothing;
    get diagnostics v_inserted = row_count;
  else
    v_inserted := 1;
  end if;

  if v_inserted = 1 then
    update public.trippy_profiles
      set usdt_balance = usdt_balance + v_usdt,
          trippy_token_balance = trippy_token_balance + v_tokens,
          onboarding_completed_at = now(),
          updated_at = now()
      where x_user_id = p_x_user_id;
  else
    update public.trippy_profiles
      set onboarding_completed_at = coalesce(onboarding_completed_at, now())
      where x_user_id = p_x_user_id;
    v_usdt := 0;
    v_tokens := 0;
  end if;

  return query select true, v_usdt, v_tokens, p.usdt_balance, p.trippy_token_balance
    from public.trippy_profiles p where p.x_user_id = p_x_user_id;
end;
$$;
revoke all on function public.trippy_confirm_onboarding(text) from public, anon, authenticated;
grant execute on function public.trippy_confirm_onboarding(text) to service_role;
