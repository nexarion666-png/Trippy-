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
