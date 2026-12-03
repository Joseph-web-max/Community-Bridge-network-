-- CommunityBridge national multi-sector reporting and partner network
-- Run AFTER supabase/schema.sql and 202611230001_institutional_v2.sql.
-- Safe to re-run.

create extension if not exists pgcrypto;

alter table public.fb_incidents
  add column if not exists sector text not null default 'other',
  add column if not exists incident_type text not null default 'other',
  add column if not exists county text,
  add column if not exists incident_title text;

create index if not exists fb_incidents_org_sector_recent
  on public.fb_incidents(org_id, sector, created_at desc);
create index if not exists fb_incidents_org_county_recent
  on public.fb_incidents(org_id, county, created_at desc);

-- Organisations register the services they provide. Listings are private until
-- verified by the CommunityBridge platform administrator.
create table if not exists public.cb_service_registry (
  id uuid primary key default gen_random_uuid(),
  owner_org_id uuid not null references public.fb_orgs(id) on delete cascade,
  service_name text not null,
  sector text not null,
  categories text[] not null default '{}',
  country text not null default 'Kenya',
  county text,
  coverage_counties text[] not null default '{}',
  latitude double precision,
  longitude double precision,
  public_phone text,
  public_email text,
  website text check (website is null or website ~* '^https?://'),
  coverage_notes text,
  accepts_incidents boolean not null default false,
  public_listing boolean not null default true,
  verified boolean not null default false,
  is_active boolean not null default true,
  verification_note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cb_service_registry_sector_county
  on public.cb_service_registry(sector, county, verified, is_active);
create index if not exists cb_service_registry_geo on public.cb_service_registry using gist (point(longitude, latitude)) where latitude is not null and longitude is not null;
create index if not exists cb_service_registry_org
  on public.cb_service_registry(owner_org_id, created_at desc);

-- A report remains in the receiving organisation's incident inbox. Referrals
-- give a participating provider a controlled view of the case and its updates.
create table if not exists public.cb_incident_referrals (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.fb_incidents(id) on delete cascade,
  source_org_id uuid not null references public.fb_orgs(id) on delete cascade,
  target_org_id uuid not null references public.fb_orgs(id) on delete cascade,
  service_id uuid not null references public.cb_service_registry(id) on delete cascade,
  sector text not null,
  incident_ref text not null,
  incident_title text,
  location_text text,
  description text not null,
  evidence_paths jsonb not null default '[]'::jsonb,
  severity text not null default 'unknown',
  reporter_contact text,
  referral_status text not null default 'sent'
    check (referral_status in ('sent','acknowledged','in_progress','resolved','declined')),
  notification_status text not null default 'not_configured'
    check (notification_status in ('not_configured','pending','accepted_by_provider','failed')),
  notification_error text,
  response_note text,
  sent_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(incident_id, service_id)
);
create index if not exists cb_referrals_target_recent
  on public.cb_incident_referrals(target_org_id, referral_status, sent_at desc);
create index if not exists cb_referrals_source_recent
  on public.cb_incident_referrals(source_org_id, sent_at desc);

alter table public.cb_incident_referrals
  add column if not exists evidence_paths jsonb not null default '[]'::jsonb;

alter table public.cb_service_registry enable row level security;
alter table public.cb_incident_referrals enable row level security;

grant select, insert, update, delete on public.cb_service_registry to authenticated;
grant select, update on public.cb_incident_referrals to authenticated;
grant all on public.cb_service_registry, public.cb_incident_referrals to service_role;

drop policy if exists cb_services_read on public.cb_service_registry;
create policy cb_services_read on public.cb_service_registry
  for select to authenticated using (public.fb_is_member(owner_org_id));
drop policy if exists cb_services_insert on public.cb_service_registry;
create policy cb_services_insert on public.cb_service_registry
  for insert to authenticated with check (public.fb_is_admin(owner_org_id));
drop policy if exists cb_services_update on public.cb_service_registry;
create policy cb_services_update on public.cb_service_registry
  for update to authenticated using (public.fb_is_admin(owner_org_id))
  with check (public.fb_is_admin(owner_org_id));
drop policy if exists cb_services_delete on public.cb_service_registry;
create policy cb_services_delete on public.cb_service_registry
  for delete to authenticated using (public.fb_is_admin(owner_org_id));

drop policy if exists cb_referrals_read on public.cb_incident_referrals;
create policy cb_referrals_read on public.cb_incident_referrals
  for select to authenticated using (
    public.fb_is_member(source_org_id) or public.fb_is_member(target_org_id)
  );
drop policy if exists cb_referrals_update on public.cb_incident_referrals;
create policy cb_referrals_update on public.cb_incident_referrals
  for update to authenticated using (public.fb_can_write(target_org_id))
  with check (public.fb_can_write(target_org_id));

-- Private evidence bucket. Only Edge Functions using the server key can upload
-- or create short-lived signed download URLs; no public object listing/read.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-evidence', 'community-evidence', false, 10485760,
        array['image/jpeg','image/png','image/webp','application/pdf','video/mp4'])
on conflict (id) do update set public=false, file_size_limit=10485760,
  allowed_mime_types=excluded.allowed_mime_types;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='cb_incident_referrals') then
    alter publication supabase_realtime add table public.cb_incident_referrals;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='cb_service_registry') then
    alter publication supabase_realtime add table public.cb_service_registry;
  end if;
end $$;

comment on table public.cb_service_registry is 'Partner service listings; visible to members of the owning organisation and public only through a verified directory Edge Function.';
comment on table public.cb_incident_referrals is 'Controlled cross-organisation referrals for CommunityBridge incidents.';
comment on column public.fb_incidents.source_payload is 'Structured intake metadata may include sector-specific fields and private evidence object paths; never expose directly through a public endpoint.';
