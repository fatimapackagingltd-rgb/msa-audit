-- MSA schedule 2027: linked to employees by P# and name
-- Run this whole file once in Supabase: SQL Editor > New query > Run

create table if not exists public.msa_schedule (
  id uuid primary key default gen_random_uuid(),
  sr_no int,
  p_number text not null,
  employee_name text not null,
  designation text,
  department text,
  audit_month date not null,
  area text not null,
  audit_id uuid references public.audits(id) on delete set null,
  completed_at timestamptz,
  completed_by uuid references auth.users(id) on delete set null,
  unique (p_number, audit_month)
);

alter table public.msa_schedule enable row level security;

-- True when the logged-in user's profile has this P# AND this name
create or replace function public.schedule_is_mine(p_pno text, p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles pr
    where pr.id = auth.uid()
      and pr.p_number = p_pno
      and upper(trim(coalesce(pr.full_name, ''))) = upper(trim(p_name))
  );
$$;

drop policy if exists "schedule read own or admin" on public.msa_schedule;
create policy "schedule read own or admin" on public.msa_schedule
  for select using (public.is_hse_admin() or public.schedule_is_mine(p_number, employee_name));

drop policy if exists "admin manage schedule" on public.msa_schedule;
create policy "admin manage schedule" on public.msa_schedule
  for all using (public.is_hse_admin()) with check (public.is_hse_admin());

-- Called by the app after an employee submits a scheduled audit
create or replace function public.complete_schedule(p_schedule_id uuid, p_audit_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.msa_schedule s
    where s.id = p_schedule_id and public.schedule_is_mine(s.p_number, s.employee_name)
  ) then
    raise exception 'This scheduled audit is not assigned to you';
  end if;
  if not exists (select 1 from public.audits a where a.id = p_audit_id and a.user_id = auth.uid()) then
    raise exception 'Audit not found for this user';
  end if;
  update public.msa_schedule
     set audit_id = p_audit_id, completed_at = now(), completed_by = auth.uid()
   where id = p_schedule_id and audit_id is null;
end;
$$;

grant execute on function public.complete_schedule(uuid, uuid) to authenticated;

-- Load the 2027 schedule (120 audits)
insert into public.msa_schedule (sr_no, p_number, employee_name, designation, department, audit_month, area)
values
  (1, 'FPL-244', 'Noman Irshad', 'HSE Lead', 'HSE', '2027-01-01', 'Production Hall-I'),
  (2, 'FPL-15016', 'Muhammad Ismail Taqi', 'Incharge (Weaving)', 'Weaving', '2027-01-01', 'Production Hall-II'),
  (3, 'FPL-15071', 'Muhammad Imran', 'Executive (Quality Control)', 'QC', '2027-01-01', 'Service bay'),
  (4, 'FPL-15195', 'Hajat', 'Incharge (Finishing)', 'Finishing', '2027-01-01', 'Finishing Hall'),
  (5, 'FPL-15261', 'Muhammad Tariq', 'Executive (Tape-Line)', 'Tape Line', '2027-01-01', 'Raw Material Storage'),
  (6, 'FPL-15267', 'Salman Afzaal', 'Executive Accounts Plant', 'Accounts', '2027-01-01', 'Other areas'),
  (7, 'FPL-15268', 'Kashif Nadeem', 'Executive Store', 'Supply Chain', '2027-01-01', 'Production Hall-I'),
  (8, 'FPL-15335', 'Mohammad Imran', 'Incharge (Coating)', 'Coating Line', '2027-01-01', 'Production Hall-II'),
  (9, 'FPL-15350', 'Tasawar Shahzad', 'Incharge (Starkon)', 'STARKON', '2027-01-01', 'Service bay'),
  (10, 'FPL-15644', 'SHEHROZ', 'GTE POLYMER', 'Production', '2027-01-01', 'Finishing Hall'),
  (11, 'FPL-15003', 'Imran Shahid', 'Civil Work Incharge', 'Civil /HSE', '2027-02-01', 'Raw Material Storage'),
  (12, 'FPL-15421', 'Hafiz Muhammad Fayyaz', 'Manager Production', 'Production', '2027-02-01', 'Other areas'),
  (13, 'FPL-15548', 'M. Shahbaz Qamar', 'Assistant Manager Electrical', 'Electrical', '2027-02-01', 'Production Hall-I'),
  (14, 'FPL-15637', 'Muhammad Mannan Ali', 'Quality controller (BOPP)', 'QC', '2027-02-01', 'Production Hall-II'),
  (15, 'FPL-15640', 'Assad Meer', 'Mechanical Engineer', 'Mechanical', '2027-02-01', 'Service bay'),
  (16, 'FPL-15643', 'MUAZ AHMAD', 'GTE Electrical', 'Electrical', '2027-02-01', 'Finishing Hall'),
  (17, 'FPL-15576', 'Arslan Saeed', 'Electrical Engineer', 'ELECTRICAL', '2027-02-01', 'Raw Material Storage'),
  (18, 'FPL-15639', 'Umair Mushtaq', 'Technical Manager', 'Mechanical', '2027-02-01', 'Other areas'),
  (19, 'FPL-15624', 'Waqas Rashid', 'Rotogravure Incharge', 'Printing', '2027-02-01', 'Production Hall-I'),
  (20, 'FPL-15646', 'Muhammad Qasim', 'ACCOUNTS OFFICER', 'Accounts', '2027-02-01', 'Production Hall-II'),
  (1, 'FPL-244', 'Noman Irshad', 'HSE Lead', 'HSE', '2027-03-01', 'Production Hall-II'),
  (2, 'FPL-15016', 'Muhammad Ismail Taqi', 'Incharge (Weaving)', 'Weaving', '2027-03-01', 'Service bay'),
  (3, 'FPL-15071', 'Muhammad Imran', 'Executive (Quality Control)', 'QC', '2027-03-01', 'Finishing Hall'),
  (4, 'FPL-15195', 'Hajat', 'Incharge (Finishing)', 'Finishing', '2027-03-01', 'Raw Material Storage'),
  (5, 'FPL-15261', 'Muhammad Tariq', 'Executive (Tape-Line)', 'Tape Line', '2027-03-01', 'Other areas'),
  (6, 'FPL-15267', 'Salman Afzaal', 'Executive Accounts Plant', 'Accounts', '2027-03-01', 'Production Hall-I'),
  (7, 'FPL-15268', 'Kashif Nadeem', 'Executive Store', 'Supply Chain', '2027-03-01', 'Production Hall-II'),
  (8, 'FPL-15335', 'Mohammad Imran', 'Incharge (Coating)', 'Coating Line', '2027-03-01', 'Service bay'),
  (9, 'FPL-15350', 'Tasawar Shahzad', 'Incharge (Starkon)', 'STARKON', '2027-03-01', 'Finishing Hall'),
  (10, 'FPL-15644', 'SHEHROZ', 'GTE POLYMER', 'Production', '2027-03-01', 'Raw Material Storage'),
  (11, 'FPL-15003', 'Imran Shahid', 'Civil Work Incharge', 'Civil /HSE', '2027-04-01', 'Other areas'),
  (12, 'FPL-15421', 'Hafiz Muhammad Fayyaz', 'Manager Production', 'Production', '2027-04-01', 'Production Hall-I'),
  (13, 'FPL-15548', 'M. Shahbaz Qamar', 'Assistant Manager Electrical', 'Electrical', '2027-04-01', 'Production Hall-II'),
  (14, 'FPL-15637', 'Muhammad Mannan Ali', 'Quality controller (BOPP)', 'QC', '2027-04-01', 'Service bay'),
  (15, 'FPL-15640', 'Assad Meer', 'Mechanical Engineer', 'Mechanical', '2027-04-01', 'Finishing Hall'),
  (16, 'FPL-15643', 'MUAZ AHMAD', 'GTE Electrical', 'Electrical', '2027-04-01', 'Raw Material Storage'),
  (17, 'FPL-15576', 'Arslan Saeed', 'Electrical Engineer', 'ELECTRICAL', '2027-04-01', 'Other areas'),
  (18, 'FPL-15639', 'Umair Mushtaq', 'Technical Manager', 'Mechanical', '2027-04-01', 'Production Hall-I'),
  (19, 'FPL-15624', 'Waqas Rashid', 'Rotogravure Incharge', 'Printing', '2027-04-01', 'Production Hall-II'),
  (20, 'FPL-15646', 'Muhammad Qasim', 'ACCOUNTS OFFICER', 'Accounts', '2027-04-01', 'Service bay'),
  (1, 'FPL-244', 'Noman Irshad', 'HSE Lead', 'HSE', '2027-05-01', 'Service bay'),
  (2, 'FPL-15016', 'Muhammad Ismail Taqi', 'Incharge (Weaving)', 'Weaving', '2027-05-01', 'Finishing Hall'),
  (3, 'FPL-15071', 'Muhammad Imran', 'Executive (Quality Control)', 'QC', '2027-05-01', 'Raw Material Storage'),
  (4, 'FPL-15195', 'Hajat', 'Incharge (Finishing)', 'Finishing', '2027-05-01', 'Other areas'),
  (5, 'FPL-15261', 'Muhammad Tariq', 'Executive (Tape-Line)', 'Tape Line', '2027-05-01', 'Production Hall-I'),
  (6, 'FPL-15267', 'Salman Afzaal', 'Executive Accounts Plant', 'Accounts', '2027-05-01', 'Production Hall-II'),
  (7, 'FPL-15268', 'Kashif Nadeem', 'Executive Store', 'Supply Chain', '2027-05-01', 'Service bay'),
  (8, 'FPL-15335', 'Mohammad Imran', 'Incharge (Coating)', 'Coating Line', '2027-05-01', 'Finishing Hall'),
  (9, 'FPL-15350', 'Tasawar Shahzad', 'Incharge (Starkon)', 'STARKON', '2027-05-01', 'Raw Material Storage'),
  (10, 'FPL-15644', 'SHEHROZ', 'GTE POLYMER', 'Production', '2027-05-01', 'Other areas'),
  (11, 'FPL-15003', 'Imran Shahid', 'Civil Work Incharge', 'Civil /HSE', '2027-06-01', 'Production Hall-I'),
  (12, 'FPL-15421', 'Hafiz Muhammad Fayyaz', 'Manager Production', 'Production', '2027-06-01', 'Production Hall-II'),
  (13, 'FPL-15548', 'M. Shahbaz Qamar', 'Assistant Manager Electrical', 'Electrical', '2027-06-01', 'Service bay'),
  (14, 'FPL-15637', 'Muhammad Mannan Ali', 'Quality controller (BOPP)', 'QC', '2027-06-01', 'Finishing Hall'),
  (15, 'FPL-15640', 'Assad Meer', 'Mechanical Engineer', 'Mechanical', '2027-06-01', 'Raw Material Storage'),
  (16, 'FPL-15643', 'MUAZ AHMAD', 'GTE Electrical', 'Electrical', '2027-06-01', 'Other areas'),
  (17, 'FPL-15576', 'Arslan Saeed', 'Electrical Engineer', 'ELECTRICAL', '2027-06-01', 'Production Hall-I'),
  (18, 'FPL-15639', 'Umair Mushtaq', 'Technical Manager', 'Mechanical', '2027-06-01', 'Production Hall-II'),
  (19, 'FPL-15624', 'Waqas Rashid', 'Rotogravure Incharge', 'Printing', '2027-06-01', 'Service bay'),
  (20, 'FPL-15646', 'Muhammad Qasim', 'ACCOUNTS OFFICER', 'Accounts', '2027-06-01', 'Finishing Hall'),
  (1, 'FPL-244', 'Noman Irshad', 'HSE Lead', 'HSE', '2027-07-01', 'Finishing Hall'),
  (2, 'FPL-15016', 'Muhammad Ismail Taqi', 'Incharge (Weaving)', 'Weaving', '2027-07-01', 'Raw Material Storage'),
  (3, 'FPL-15071', 'Muhammad Imran', 'Executive (Quality Control)', 'QC', '2027-07-01', 'Other areas'),
  (4, 'FPL-15195', 'Hajat', 'Incharge (Finishing)', 'Finishing', '2027-07-01', 'Production Hall-I'),
  (5, 'FPL-15261', 'Muhammad Tariq', 'Executive (Tape-Line)', 'Tape Line', '2027-07-01', 'Production Hall-II'),
  (6, 'FPL-15267', 'Salman Afzaal', 'Executive Accounts Plant', 'Accounts', '2027-07-01', 'Service bay'),
  (7, 'FPL-15268', 'Kashif Nadeem', 'Executive Store', 'Supply Chain', '2027-07-01', 'Finishing Hall'),
  (8, 'FPL-15335', 'Mohammad Imran', 'Incharge (Coating)', 'Coating Line', '2027-07-01', 'Raw Material Storage'),
  (9, 'FPL-15350', 'Tasawar Shahzad', 'Incharge (Starkon)', 'STARKON', '2027-07-01', 'Other areas'),
  (10, 'FPL-15644', 'SHEHROZ', 'GTE POLYMER', 'Production', '2027-07-01', 'Production Hall-I'),
  (11, 'FPL-15003', 'Imran Shahid', 'Civil Work Incharge', 'Civil /HSE', '2027-08-01', 'Production Hall-II'),
  (12, 'FPL-15421', 'Hafiz Muhammad Fayyaz', 'Manager Production', 'Production', '2027-08-01', 'Service bay'),
  (13, 'FPL-15548', 'M. Shahbaz Qamar', 'Assistant Manager Electrical', 'Electrical', '2027-08-01', 'Finishing Hall'),
  (14, 'FPL-15637', 'Muhammad Mannan Ali', 'Quality controller (BOPP)', 'QC', '2027-08-01', 'Raw Material Storage'),
  (15, 'FPL-15640', 'Assad Meer', 'Mechanical Engineer', 'Mechanical', '2027-08-01', 'Other areas'),
  (16, 'FPL-15643', 'MUAZ AHMAD', 'GTE Electrical', 'Electrical', '2027-08-01', 'Production Hall-I'),
  (17, 'FPL-15576', 'Arslan Saeed', 'Electrical Engineer', 'ELECTRICAL', '2027-08-01', 'Production Hall-II'),
  (18, 'FPL-15639', 'Umair Mushtaq', 'Technical Manager', 'Mechanical', '2027-08-01', 'Service bay'),
  (19, 'FPL-15624', 'Waqas Rashid', 'Rotogravure Incharge', 'Printing', '2027-08-01', 'Finishing Hall'),
  (20, 'FPL-15646', 'Muhammad Qasim', 'ACCOUNTS OFFICER', 'Accounts', '2027-08-01', 'Raw Material Storage'),
  (1, 'FPL-244', 'Noman Irshad', 'HSE Lead', 'HSE', '2027-09-01', 'Raw Material Storage'),
  (2, 'FPL-15016', 'Muhammad Ismail Taqi', 'Incharge (Weaving)', 'Weaving', '2027-09-01', 'Other areas'),
  (3, 'FPL-15071', 'Muhammad Imran', 'Executive (Quality Control)', 'QC', '2027-09-01', 'Production Hall-I'),
  (4, 'FPL-15195', 'Hajat', 'Incharge (Finishing)', 'Finishing', '2027-09-01', 'Production Hall-II'),
  (5, 'FPL-15261', 'Muhammad Tariq', 'Executive (Tape-Line)', 'Tape Line', '2027-09-01', 'Service bay'),
  (6, 'FPL-15267', 'Salman Afzaal', 'Executive Accounts Plant', 'Accounts', '2027-09-01', 'Finishing Hall'),
  (7, 'FPL-15268', 'Kashif Nadeem', 'Executive Store', 'Supply Chain', '2027-09-01', 'Raw Material Storage'),
  (8, 'FPL-15335', 'Mohammad Imran', 'Incharge (Coating)', 'Coating Line', '2027-09-01', 'Other areas'),
  (9, 'FPL-15350', 'Tasawar Shahzad', 'Incharge (Starkon)', 'STARKON', '2027-09-01', 'Production Hall-I'),
  (10, 'FPL-15644', 'SHEHROZ', 'GTE POLYMER', 'Production', '2027-09-01', 'Production Hall-II'),
  (11, 'FPL-15003', 'Imran Shahid', 'Civil Work Incharge', 'Civil /HSE', '2027-10-01', 'Service bay'),
  (12, 'FPL-15421', 'Hafiz Muhammad Fayyaz', 'Manager Production', 'Production', '2027-10-01', 'Finishing Hall'),
  (13, 'FPL-15548', 'M. Shahbaz Qamar', 'Assistant Manager Electrical', 'Electrical', '2027-10-01', 'Raw Material Storage'),
  (14, 'FPL-15637', 'Muhammad Mannan Ali', 'Quality controller (BOPP)', 'QC', '2027-10-01', 'Other areas'),
  (15, 'FPL-15640', 'Assad Meer', 'Mechanical Engineer', 'Mechanical', '2027-10-01', 'Production Hall-I'),
  (16, 'FPL-15643', 'MUAZ AHMAD', 'GTE Electrical', 'Electrical', '2027-10-01', 'Production Hall-II'),
  (17, 'FPL-15576', 'Arslan Saeed', 'Electrical Engineer', 'ELECTRICAL', '2027-10-01', 'Service bay'),
  (18, 'FPL-15639', 'Umair Mushtaq', 'Technical Manager', 'Mechanical', '2027-10-01', 'Finishing Hall'),
  (19, 'FPL-15624', 'Waqas Rashid', 'Rotogravure Incharge', 'Printing', '2027-10-01', 'Raw Material Storage'),
  (20, 'FPL-15646', 'Muhammad Qasim', 'ACCOUNTS OFFICER', 'Accounts', '2027-10-01', 'Other areas'),
  (1, 'FPL-244', 'Noman Irshad', 'HSE Lead', 'HSE', '2027-11-01', 'Other areas'),
  (2, 'FPL-15016', 'Muhammad Ismail Taqi', 'Incharge (Weaving)', 'Weaving', '2027-11-01', 'Production Hall-I'),
  (3, 'FPL-15071', 'Muhammad Imran', 'Executive (Quality Control)', 'QC', '2027-11-01', 'Production Hall-II'),
  (4, 'FPL-15195', 'Hajat', 'Incharge (Finishing)', 'Finishing', '2027-11-01', 'Service bay'),
  (5, 'FPL-15261', 'Muhammad Tariq', 'Executive (Tape-Line)', 'Tape Line', '2027-11-01', 'Finishing Hall'),
  (6, 'FPL-15267', 'Salman Afzaal', 'Executive Accounts Plant', 'Accounts', '2027-11-01', 'Raw Material Storage'),
  (7, 'FPL-15268', 'Kashif Nadeem', 'Executive Store', 'Supply Chain', '2027-11-01', 'Other areas'),
  (8, 'FPL-15335', 'Mohammad Imran', 'Incharge (Coating)', 'Coating Line', '2027-11-01', 'Production Hall-I'),
  (9, 'FPL-15350', 'Tasawar Shahzad', 'Incharge (Starkon)', 'STARKON', '2027-11-01', 'Production Hall-II'),
  (10, 'FPL-15644', 'SHEHROZ', 'GTE POLYMER', 'Production', '2027-11-01', 'Service bay'),
  (11, 'FPL-15003', 'Imran Shahid', 'Civil Work Incharge', 'Civil /HSE', '2027-12-01', 'Finishing Hall'),
  (12, 'FPL-15421', 'Hafiz Muhammad Fayyaz', 'Manager Production', 'Production', '2027-12-01', 'Raw Material Storage'),
  (13, 'FPL-15548', 'M. Shahbaz Qamar', 'Assistant Manager Electrical', 'Electrical', '2027-12-01', 'Other areas'),
  (14, 'FPL-15637', 'Muhammad Mannan Ali', 'Quality controller (BOPP)', 'QC', '2027-12-01', 'Production Hall-I'),
  (15, 'FPL-15640', 'Assad Meer', 'Mechanical Engineer', 'Mechanical', '2027-12-01', 'Production Hall-II'),
  (16, 'FPL-15643', 'MUAZ AHMAD', 'GTE Electrical', 'Electrical', '2027-12-01', 'Service bay'),
  (17, 'FPL-15576', 'Arslan Saeed', 'Electrical Engineer', 'ELECTRICAL', '2027-12-01', 'Finishing Hall'),
  (18, 'FPL-15639', 'Umair Mushtaq', 'Technical Manager', 'Mechanical', '2027-12-01', 'Raw Material Storage'),
  (19, 'FPL-15624', 'Waqas Rashid', 'Rotogravure Incharge', 'Printing', '2027-12-01', 'Other areas'),
  (20, 'FPL-15646', 'Muhammad Qasim', 'ACCOUNTS OFFICER', 'Accounts', '2027-12-01', 'Production Hall-I')
on conflict (p_number, audit_month) do nothing;
