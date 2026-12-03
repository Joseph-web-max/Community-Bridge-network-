-- CommunityBridge 3.0 additive national / enterprise capabilities.
-- Run after supabase/schema.sql and the two existing CommunityBridge migrations.
-- This migration is additive: it preserves fb_* records, identifiers and existing intake workflows.

create extension if not exists pgcrypto;

-- Operational lifecycle metadata. Existing status values and rows are retained.
alter table public.fb_incidents
  add column if not exists acknowledged_at timestamptz,
  add column if not exists assigned_at timestamptz,
  add column if not exists assigned_team text,
  add column if not exists resolution_note text,
  add column if not exists last_public_update_at timestamptz,
  add column if not exists client_submission_id uuid;

create unique index if not exists fb_incidents_client_submission_unique
  on public.fb_incidents(org_id, client_submission_id) where client_submission_id is not null;

create index if not exists fb_incidents_org_acknowledgement
  on public.fb_incidents(org_id, status, created_at desc)
  where status not in ('resolved','closed','rejected');

-- Tenant-scoped incident lifecycle. Written by database trigger, readable by the
-- members of the receiving organisation, and does not expose reporter contact data.
create table if not exists public.cb_incident_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.fb_orgs(id) on delete cascade,
  incident_id uuid not null references public.fb_incidents(id) on delete cascade,
  event_type text not null,
  summary text not null,
  actor_id uuid references auth.users(id) on delete set null,
  event_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists cb_incident_events_incident_recent
  on public.cb_incident_events(org_id, incident_id, created_at desc);
alter table public.cb_incident_events enable row level security;
grant select on public.cb_incident_events to authenticated;
grant all on public.cb_incident_events to service_role;
drop policy if exists cb_incident_events_read on public.cb_incident_events;
create policy cb_incident_events_read on public.cb_incident_events
  for select to authenticated using (public.fb_is_member(org_id));

create or replace function public.cb_capture_incident_lifecycle() returns trigger
language plpgsql security definer set search_path = public as $$
declare ev text; msg text; detail jsonb;
begin
  if TG_OP = 'INSERT' then
    ev := 'submitted'; msg := 'Incident report received';
    detail := jsonb_build_object('status', new.status, 'verification_status', new.verification_status, 'channel', new.channel, 'sector', new.sector);
  else
    if old.status is distinct from new.status then
      ev := case new.status when 'acknowledged' then 'acknowledged' when 'in_progress' then 'work_started' when 'resolved' then 'resolved' when 'closed' then 'closed' when 'rejected' then 'rejected' else 'status_changed' end;
      msg := 'Incident status changed to ' || replace(new.status, '_', ' ');
      detail := jsonb_build_object('from', old.status, 'to', new.status);
    elsif old.verification_status is distinct from new.verification_status then
      ev := 'verification_changed'; msg := 'Verification status changed to ' || replace(new.verification_status, '_', ' ');
      detail := jsonb_build_object('from', old.verification_status, 'to', new.verification_status);
    elsif old.assigned_to is distinct from new.assigned_to or old.assigned_team is distinct from new.assigned_team then
      ev := 'assignment_changed'; msg := 'Incident assignment updated';
      detail := jsonb_build_object('team_assigned', new.assigned_team is not null, 'user_assigned', new.assigned_to is not null);
    else
      return new;
    end if;
  end if;
  insert into public.cb_incident_events(org_id, incident_id, event_type, summary, actor_id, event_data)
  values (new.org_id, new.id, ev, msg, auth.uid(), coalesce(detail, '{}'::jsonb));
  return new;
end $$;
drop trigger if exists cb_incident_lifecycle_capture on public.fb_incidents;
create trigger cb_incident_lifecycle_capture
  after insert or update of status, verification_status, assigned_to, assigned_team
  on public.fb_incidents for each row execute function public.cb_capture_incident_lifecycle();

-- Configurable acknowledgement / resolution targets. Defaults are deliberately
-- not inserted: each institution must approve its own response commitments.
create table if not exists public.cb_response_sla (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.fb_orgs(id) on delete cascade,
  sector text not null default 'all',
  acknowledgement_minutes integer not null check (acknowledgement_minutes between 1 and 10080),
  resolution_minutes integer check (resolution_minutes is null or resolution_minutes between 1 and 43200),
  escalation_team text,
  enabled boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique(org_id, sector)
);
create index if not exists cb_response_sla_org on public.cb_response_sla(org_id, enabled, sector);

-- Escalation records are explicit actions, not automatic emergency dispatch.
create table if not exists public.cb_incident_escalations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.fb_orgs(id) on delete cascade,
  incident_id uuid not null references public.fb_incidents(id) on delete cascade,
  escalation_stage integer not null default 1 check (escalation_stage between 1 and 5),
  reason text not null,
  target_team text,
  status text not null default 'open' check (status in ('open','acknowledged','actioned','cancelled')),
  created_by uuid references auth.users(id) on delete set null,
  acknowledged_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(incident_id, escalation_stage)
);
create index if not exists cb_escalations_org_recent
  on public.cb_incident_escalations(org_id, status, created_at desc);

-- Resource availability for authorised operational teams.
create table if not exists public.cb_response_resources (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.fb_orgs(id) on delete cascade,
  resource_name text not null,
  resource_type text not null,
  county text,
  location_text text,
  latitude double precision,
  longitude double precision,
  capacity integer not null default 1 check (capacity >= 0),
  available_units integer not null default 0 check (available_units >= 0 and available_units <= capacity),
  availability_status text not null default 'available' check (availability_status in ('available','limited','deployed','unavailable','maintenance')),
  contact_name text,
  contact_phone text,
  is_public boolean not null default false,
  notes text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cb_resources_org_status
  on public.cb_response_resources(org_id, availability_status, resource_type);

-- Community projects with milestone updates and evidence references.
create table if not exists public.cb_community_projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.fb_orgs(id) on delete cascade,
  project_name text not null,
  sector text not null default 'public_projects',
  county text,
  location_text text,
  description text,
  responsible_team text,
  status text not null default 'planned' check (status in ('planned','approved','in_progress','delayed','completed','suspended','cancelled')),
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  budget_amount numeric(16,2) check (budget_amount is null or budget_amount >= 0),
  budget_currency text not null default 'KES',
  public_visibility boolean not null default false,
  start_date date,
  target_date date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cb_projects_org_status
  on public.cb_community_projects(org_id, status, updated_at desc);

create table if not exists public.cb_project_updates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.fb_orgs(id) on delete cascade,
  project_id uuid not null references public.cb_community_projects(id) on delete cascade,
  update_type text not null default 'progress' check (update_type in ('progress','milestone','budget','risk','completion')),
  summary text not null,
  progress_percent integer check (progress_percent is null or progress_percent between 0 and 100),
  evidence_urls jsonb not null default '[]'::jsonb,
  public_visible boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists cb_project_updates_recent on public.cb_project_updates(org_id, project_id, created_at desc);

-- Row-level security: membership is checked on every tenant-scoped record.
-- Sensitive resource contacts are only exposed to members, never by public endpoints.
do $$
declare t text;
begin
  foreach t in array array['cb_response_sla','cb_incident_escalations','cb_response_resources','cb_community_projects','cb_project_updates'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.fb_is_member(org_id))', t || '_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.fb_can_write(org_id))', t || '_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.fb_can_write(org_id)) with check (public.fb_can_write(org_id))', t || '_update', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.fb_is_admin(org_id))', t || '_delete', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Enforce tenant ownership of cross-table references as well as the row's org_id.
-- A member of one organisation cannot create an escalation against another org's
-- incident or attach a project update to a project owned by another organisation.
drop policy if exists cb_incident_escalations_insert on public.cb_incident_escalations;
create policy cb_incident_escalations_insert on public.cb_incident_escalations
  for insert to authenticated with check (
    public.fb_can_write(org_id) and exists (
      select 1 from public.fb_incidents i
      where i.id = incident_id and i.org_id = cb_incident_escalations.org_id
    )
  );
drop policy if exists cb_incident_escalations_update on public.cb_incident_escalations;
create policy cb_incident_escalations_update on public.cb_incident_escalations
  for update to authenticated using (public.fb_can_write(org_id)) with check (
    public.fb_can_write(org_id) and exists (
      select 1 from public.fb_incidents i
      where i.id = incident_id and i.org_id = cb_incident_escalations.org_id
    )
  );

drop policy if exists cb_project_updates_insert on public.cb_project_updates;
create policy cb_project_updates_insert on public.cb_project_updates
  for insert to authenticated with check (
    public.fb_can_write(org_id) and exists (
      select 1 from public.cb_community_projects p
      where p.id = project_id and p.org_id = cb_project_updates.org_id
    )
  );
drop policy if exists cb_project_updates_update on public.cb_project_updates;
create policy cb_project_updates_update on public.cb_project_updates
  for update to authenticated using (public.fb_can_write(org_id)) with check (
    public.fb_can_write(org_id) and exists (
      select 1 from public.cb_community_projects p
      where p.id = project_id and p.org_id = cb_project_updates.org_id
    )
  );

-- Update the project and append its progress history in one database transaction.
create or replace function public.cb_update_project_progress(
  p_org_id uuid, p_project_id uuid, p_status text, p_progress integer
) returns public.cb_community_projects
language plpgsql security invoker set search_path = public as $$
declare result public.cb_community_projects;
begin
  if not public.fb_can_write(p_org_id) then raise exception 'Editor or administrator access required'; end if;
  if p_status is null or p_status not in ('planned','approved','in_progress','delayed','completed','suspended','cancelled') then
    raise exception 'Invalid project status';
  end if;
  if p_progress is null or p_progress < 0 or p_progress > 100 then raise exception 'Progress must be between 0 and 100'; end if;
  update public.cb_community_projects
    set status=p_status, progress_percent=p_progress, updated_at=now()
    where id=p_project_id and org_id=p_org_id returning * into result;
  if not found then raise exception 'Project not found in this organisation'; end if;
  insert into public.cb_project_updates(org_id, project_id, update_type, summary, progress_percent, public_visible, created_by)
  values (p_org_id, p_project_id,
    case when p_status='completed' then 'completion' else 'progress' end,
    'Project status updated to ' || replace(p_status,'_',' ') || '; progress ' || p_progress || '%.',
    p_progress, false, auth.uid());
  return result;
end $$;
revoke all on function public.cb_update_project_progress(uuid,uuid,text,integer) from public, anon;
grant execute on function public.cb_update_project_progress(uuid,uuid,text,integer) to authenticated;

-- The lifecycle table is intentionally read-only to ordinary browser clients.
-- Event rows are written by the security-definer trigger above.
grant all on public.cb_incident_events to service_role;

-- Audit changes to new tenant-scoped operational records. The pre-existing
-- audit trigger function records actor + table/row, never full sensitive payloads.
do $$
declare t text;
begin
  foreach t in array array['cb_response_sla','cb_incident_escalations','cb_response_resources','cb_community_projects','cb_project_updates'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.fb_audit_mutation()', t || '_audit', t);
  end loop;
end $$;

comment on table public.cb_incident_events is 'Automated, tenant-scoped incident lifecycle history; contains no reporter contact fields.';
comment on table public.cb_response_sla is 'Organisation-approved service response targets. No default SLA is assumed.';
comment on table public.cb_incident_escalations is 'Recorded supervisor escalations. An escalation is not proof of dispatch or assistance.';
comment on table public.cb_response_resources is 'Private resource availability for authorised organisational members.';
comment on table public.cb_community_projects is 'Institutional community-project register with controlled public visibility.';

-- Publish new organisation-scoped operational tables for the authenticated
-- workspace's Supabase Realtime subscriptions. Public unauthenticated users
-- still have no table access through RLS.
do $$
declare t text;
begin
  foreach t in array array['cb_incident_events','cb_response_sla','cb_incident_escalations','cb_response_resources','cb_community_projects','cb_project_updates'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname='supabase_realtime' and schemaname='public' and tablename=t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
