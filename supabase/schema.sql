-- Run this in Supabase: SQL Editor > New query > Run

create table public.audits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  msa_date date not null default current_date,
  accompanied_by text not null,
  audited_by text not null,
  area_audited text,
  start_time time,
  end_time time,
  no_of_safety_contacts int not null default 0,
  submitted_by text,
  created_at timestamptz not null default now()
);

create table public.audit_contacts (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.audits(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sort_order int not null default 0,
  job_description text,
  ptw_no text,
  ptw_type text,
  employee_name text,
  employee_type text check (employee_type in ('FPL', 'FPL Contractor')),
  overall_feedback text check (overall_feedback in ('Good', 'Satisfactory', 'Poor'))
);

create table public.audit_observations (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.audits(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sort_order int not null default 0,
  description text,
  observation_type text check (observation_type in ('Good Observation', 'Unsafe Act', 'Unsafe Condition')),
  injury_classification text check (injury_classification in ('Fatality Observation', 'Serious Injury', 'Minor Injury', 'N/A')),
  observation_category text,
  observation_subcategory text,
  responsible_person text,
  responsible_dept text,
  responsible_section text,
  consent_taken text check (consent_taken in ('Yes', 'No', 'N/A')),
  on_spot_closure text check (on_spot_closure in ('Yes', 'No', 'N/A')),
  target_date date,
  shared_with_unit_owner text check (shared_with_unit_owner in ('Yes', 'No'))
);

create index on public.audit_contacts (audit_id);
create index on public.audit_observations (audit_id);

alter table public.audits enable row level security;
alter table public.audit_contacts enable row level security;
alter table public.audit_observations enable row level security;

create policy "own audits" on public.audits
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own contacts" on public.audit_contacts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own observations" on public.audit_observations
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
