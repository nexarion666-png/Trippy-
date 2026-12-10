-- Ensure every quest can store its own destination link (also includes the earlier task-link migration).
alter table public.trippy_quests add column if not exists task_url text;
alter table public.trippy_quests drop constraint if exists trippy_quests_task_url_https_check;
alter table public.trippy_quests add constraint trippy_quests_task_url_https_check
  check (task_url is null or (length(task_url) <= 2048 and task_url ~ '^https://[^[:space:]]+$'));

-- Onboarding-style quest link-open tracking and explicit self-confirmation.
alter table public.trippy_user_quests add column if not exists opened_at timestamptz;

create or replace function public.trippy_complete_quest(p_x_user_id text,p_quest_id uuid)
returns table(completed boolean,credited_usdt numeric,credited_trippy_tokens bigint,balance_usdt numeric,balance_trippy_tokens bigint)
language plpgsql security definer set search_path=public as $$
declare v_user_quest public.trippy_user_quests%rowtype; v_quest public.trippy_quests%rowtype; v_inserted integer:=0; v_usdt numeric(18,6); v_tokens bigint;
begin
 if p_x_user_id is null or length(trim(p_x_user_id))=0 then raise exception 'User identity is required'; end if;
 select * into v_user_quest from public.trippy_user_quests where x_user_id=p_x_user_id and quest_id=p_quest_id for update;
 if not found or v_user_quest.opened_at is null then raise exception 'Please open this task link before confirming completion'; end if;
 if v_user_quest.status in ('claimed','approved') then raise exception 'This quest has already been completed'; end if;
 select * into v_quest from public.trippy_quests where id=p_quest_id for share;
 if not found or not v_quest.is_active or (v_quest.starts_at is not null and v_quest.starts_at>now()) or (v_quest.ends_at is not null and v_quest.ends_at<=now()) then raise exception 'This quest is not currently available'; end if;
 perform 1 from public.trippy_profiles where x_user_id=p_x_user_id and onboarding_completed_at is not null for update;
 if not found then raise exception 'Complete onboarding first'; end if;
 v_usdt:=coalesce(v_quest.reward_usdt,0); v_tokens:=coalesce(v_quest.reward_trippy_tokens,0);
 if v_usdt>0 or v_tokens>0 then
  insert into public.trippy_reward_ledger(x_user_id,quest_id,event_type,idempotency_key,amount_usdt,amount_trippy_tokens,status,description,processed_at)
  values(p_x_user_id,p_quest_id,'quest_reward','quest-task-confirm:'||p_x_user_id||':'||p_quest_id::text,v_usdt,v_tokens,'approved','Quest completed: '||v_quest.title,now())
  on conflict(idempotency_key) do nothing;
  get diagnostics v_inserted=row_count;
  if v_inserted=1 then update public.trippy_profiles set usdt_balance=usdt_balance+v_usdt,trippy_token_balance=trippy_token_balance+v_tokens,updated_at=now() where x_user_id=p_x_user_id; end if;
 end if;
 update public.trippy_user_quests set status=case when v_usdt>0 or v_tokens>0 then 'claimed' else 'approved' end,proof_url=null,submitted_at=now(),updated_at=now() where id=v_user_quest.id;
 return query select true,case when v_inserted=1 then v_usdt else 0 end,case when v_inserted=1 then v_tokens else 0 end,p.usdt_balance,p.trippy_token_balance from public.trippy_profiles p where p.x_user_id=p_x_user_id;
end; $$;
revoke all on function public.trippy_complete_quest(text,uuid) from public,anon,authenticated;
grant execute on function public.trippy_complete_quest(text,uuid) to service_role;
