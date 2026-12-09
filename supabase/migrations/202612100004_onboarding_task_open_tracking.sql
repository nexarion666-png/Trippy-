-- Record task-link opens separately from task completion.
-- Opening a link must never create a completed onboarding task.
create table if not exists public.trippy_onboarding_task_opens (
  x_user_id text not null references public.trippy_profiles(x_user_id) on delete cascade,
  task_key text not null check (task_key in ('follow_x','repost_post','like_post','comment_post','join_telegram')),
  opened_at timestamptz not null default now(),
  primary key (x_user_id, task_key)
);
alter table public.trippy_onboarding_task_opens enable row level security;
revoke all on public.trippy_onboarding_task_opens from anon, authenticated;
grant all on public.trippy_onboarding_task_opens to service_role;
