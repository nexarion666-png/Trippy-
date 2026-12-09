-- Phase 8: secure Super Admin allowlist and audit trail.
create table if not exists public.trippy_admin_allowlist (
  x_username text primary key,
  x_user_id text unique,
  role text not null default 'super_admin' check (role in ('super_admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  bound_at timestamptz
);

insert into public.trippy_admin_allowlist (x_username, role)
values
  ('nexarion11', 'super_admin'),
  ('trippyofficai11', 'super_admin'),
  ('edohballer', 'super_admin')
on conflict (x_username) do update
  set role = excluded.role,
      is_active = true;

create table if not exists public.trippy_admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_x_user_id text not null,
  actor_username text not null,
  action text not null,
  target_x_user_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists trippy_admin_audit_created_idx
  on public.trippy_admin_audit_log (created_at desc);
create index if not exists trippy_admin_audit_actor_idx
  on public.trippy_admin_audit_log (actor_x_user_id, created_at desc);

alter table public.trippy_admin_allowlist enable row level security;
alter table public.trippy_admin_audit_log enable row level security;
revoke all on public.trippy_admin_allowlist, public.trippy_admin_audit_log from anon, authenticated;
grant all on public.trippy_admin_allowlist, public.trippy_admin_audit_log to service_role;
