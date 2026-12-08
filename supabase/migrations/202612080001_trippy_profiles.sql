-- Trippy account identity store. Apply in the Supabase SQL editor before enabling X login.
create table if not exists public.trippy_profiles (
  id uuid primary key default gen_random_uuid(),
  x_user_id text not null unique,
  x_username text not null,
  display_name text not null,
  avatar_url text,
  x_access_token_encrypted text not null,
  x_refresh_token_encrypted text,
  x_token_expires_at timestamptz,
  last_x_connected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trippy_profiles_x_username_idx
  on public.trippy_profiles (lower(x_username));

alter table public.trippy_profiles enable row level security;

-- No browser role receives direct access. Server routes use the service-role key.
revoke all on table public.trippy_profiles from anon, authenticated;
grant all on table public.trippy_profiles to service_role;

create or replace function public.set_trippy_profile_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trippy_profiles_updated_at on public.trippy_profiles;
create trigger trippy_profiles_updated_at
before update on public.trippy_profiles
for each row execute procedure public.set_trippy_profile_updated_at();
