-- Trippy quest proof submissions and AI/admin review.
alter table public.trippy_quests
  add column if not exists task_type text not null default 'like';

alter table public.trippy_quests
  drop constraint if exists trippy_quests_task_type_check;
alter table public.trippy_quests
  add constraint trippy_quests_task_type_check
  check (task_type in ('like', 'repost', 'follow', 'comment', 'website'));

alter table public.trippy_user_quests
  add column if not exists proof_type text,
  add column if not exists ai_review_status text not null default 'not_used',
  add column if not exists ai_review_note text;

alter table public.trippy_user_quests
  drop constraint if exists trippy_user_quests_proof_type_check;
alter table public.trippy_user_quests
  add constraint trippy_user_quests_proof_type_check
  check (proof_type is null or proof_type in ('screenshot', 'comment_url'));

alter table public.trippy_user_quests
  drop constraint if exists trippy_user_quests_ai_review_status_check;
alter table public.trippy_user_quests
  add constraint trippy_user_quests_ai_review_status_check
  check (ai_review_status in ('not_used', 'approved', 'needs_review', 'unavailable'));

create index if not exists trippy_user_quests_pending_review_idx
  on public.trippy_user_quests (status, submitted_at desc)
  where status = 'submitted';

-- Private bucket: uploads are written/read only by the server using the service-role key.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trippy-quest-proofs', 'trippy-quest-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- Atomic bulk approval. Existing per-submission RPC enforces row locks and reward-ledger idempotency.
create or replace function public.trippy_admin_approve_all_quests(p_admin_x_user_id text)
returns table(approved_count integer, credited_submission_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_submission record;
  v_result record;
  v_approved integer := 0;
  v_credited integer := 0;
begin
  if p_admin_x_user_id is null or length(trim(p_admin_x_user_id)) = 0 then
    raise exception 'Admin identity is required';
  end if;

  for v_submission in
    select id
      from public.trippy_user_quests
     where status = 'submitted'
     order by submitted_at asc nulls last
     for update skip locked
  loop
    select * into v_result
      from public.trippy_admin_review_quest(
        v_submission.id, 'approve', p_admin_x_user_id, 'Bulk accepted by admin'
      );
    if v_result.result_status in ('claimed', 'approved') then
      v_approved := v_approved + 1;
      if coalesce(v_result.credited_usdt, 0) > 0
         or coalesce(v_result.credited_trippy_tokens, 0) > 0 then
        v_credited := v_credited + 1;
      end if;
    end if;
  end loop;

  return query select v_approved, v_credited;
end;
$$;

revoke all on function public.trippy_admin_approve_all_quests(text) from public, anon, authenticated;
grant execute on function public.trippy_admin_approve_all_quests(text) to service_role;
