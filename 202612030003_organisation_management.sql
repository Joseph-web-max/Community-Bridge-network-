-- CommunityBridge 3.0.2 — organisation creation, identity and profile management.
-- Run AFTER supabase/schema.sql and migrations 202611230001, 202612030001 and 202612030002.
-- Safe to re-run. Existing organisations, members and operational records are preserved.

create extension if not exists pgcrypto;

do $$
begin
  if to_regclass('public.fb_orgs') is null then
    raise exception 'CommunityBridge core schema is missing. Run supabase/schema.sql first.';
  end if;
  if to_regclass('public.fb_memberships') is null then
    raise exception 'CommunityBridge membership table is missing. Run supabase/schema.sql first.';
  end if;
end $$;

-- Ensure new organisation records receive a database-generated UUID.
alter table public.fb_orgs
  alter column id set default gen_random_uuid();

-- Keep the institution-profile table available even where an earlier V2 install
-- did not complete the institutional migration. The org foreign key is preserved.
create table if not exists public.fb_org_profiles (
  org_id uuid primary key references public.fb_orgs(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.fb_is_member(o uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
  select 1 from public.fb_memberships
  where org_id = o and user_id = auth.uid()
) $$;

create or replace function public.fb_is_admin(o uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
  select 1 from public.fb_memberships
  where org_id = o and user_id = auth.uid() and role = 'admin'
) $$;

-- One atomic action creates the organisation, assigns the creator as its first
-- administrator, stores the organisation details and returns its UUID.
create or replace function public.cb_create_organisation(
  p_name text,
  p_profile jsonb default '{}'::jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id uuid;
  v_name text := nullif(btrim(p_name), '');
  v_profile jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '28000', message = 'Sign in required';
  end if;
  if v_name is null then
    raise exception using errcode = '22023', message = 'Organisation name is required';
  end if;
  if length(v_name) > 160 then
    raise exception using errcode = '22023', message = 'Organisation name must be 160 characters or fewer';
  end if;
  if coalesce(jsonb_typeof(p_profile), 'object') <> 'object' then
    raise exception using errcode = '22023', message = 'Organisation profile must be a JSON object';
  end if;

  insert into public.fb_orgs(name)
  values (v_name)
  returning id into v_org_id;

  insert into public.fb_memberships(org_id, user_id, role, email)
  values (v_org_id, auth.uid(), 'admin', auth.jwt() ->> 'email');

  v_profile := jsonb_strip_nulls(jsonb_build_object(
    'display_name', v_name,
    'region', nullif(left(btrim(coalesce(p_profile ->> 'region', '')), 160), ''),
    'website', nullif(left(btrim(coalesce(p_profile ->> 'website', '')), 300), ''),
    'public_email', nullif(left(btrim(coalesce(p_profile ->> 'public_email', '')), 254), ''),
    'emergency_phone', nullif(left(btrim(coalesce(p_profile ->> 'emergency_phone', '')), 80), ''),
    'languages', nullif(left(btrim(coalesce(p_profile ->> 'languages', '')), 300), ''),
    'coverage', nullif(left(btrim(coalesce(p_profile ->> 'coverage', '')), 2000), '')
  ));

  insert into public.fb_org_profiles(org_id, data, updated_at)
  values (v_org_id, v_profile, now())
  on conflict (org_id) do update
    set data = excluded.data, updated_at = excluded.updated_at;

  return v_org_id;
end;
$$;

revoke all on function public.cb_create_organisation(text, jsonb) from public, anon;
grant execute on function public.cb_create_organisation(text, jsonb) to authenticated;

-- Ensure authenticated users can read only memberships and profiles they belong to.
alter table public.fb_orgs enable row level security;
alter table public.fb_memberships enable row level security;
alter table public.fb_org_profiles enable row level security;

drop policy if exists fb_orgs_select on public.fb_orgs;
create policy fb_orgs_select on public.fb_orgs
  for select to authenticated using (public.fb_is_member(id));

drop policy if exists fb_orgs_update on public.fb_orgs;
create policy fb_orgs_update on public.fb_orgs
  for update to authenticated using (public.fb_is_admin(id))
  with check (public.fb_is_admin(id));

drop policy if exists fb_mem_select on public.fb_memberships;
create policy fb_mem_select on public.fb_memberships
  for select to authenticated using (public.fb_is_member(org_id));

drop policy if exists fb_profiles_read on public.fb_org_profiles;
create policy fb_profiles_read on public.fb_org_profiles
  for select to authenticated using (public.fb_is_member(org_id));

drop policy if exists fb_profiles_admin_write on public.fb_org_profiles;
create policy fb_profiles_admin_write on public.fb_org_profiles
  for all to authenticated using (public.fb_is_admin(org_id))
  with check (public.fb_is_admin(org_id));

-- Table privileges are still constrained by the row-level policies above.
grant select, update on public.fb_orgs to authenticated;
grant select, update, delete on public.fb_memberships to authenticated;
grant select, insert, update on public.fb_org_profiles to authenticated;
