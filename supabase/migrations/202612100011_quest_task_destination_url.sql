-- Add a dedicated destination URL for each quest.
alter table public.trippy_quests
  add column if not exists task_url text;

alter table public.trippy_quests
  drop constraint if exists trippy_quests_task_url_https_check;

alter table public.trippy_quests
  add constraint trippy_quests_task_url_https_check
  check (task_url is null or (length(task_url) <= 2048 and task_url ~ '^https://[^[:space:]]+$'));
