-- Patient packages: contracted package, its sessions and the change history.
-- Creates three tables and makes patients.birth_date optional; existing rows are not modified.
-- Manual down (local/disposable DB only; loses packages, sessions and history, and fails while
-- a patient has no birth date):
-- begin;
-- drop table patient_changes, package_sessions, patient_packages;
-- alter table patients alter column birth_date set not null;
-- delete from schema_migrations where name = '0014_patient_packages.sql';
-- commit;

-- Only imported patients may lack it; the application still requires it when registering.
alter table patients alter column birth_date drop not null;

create table patient_packages (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients (person_id),
  billing text not null check (billing in ('package', 'per_session')),
  total_sessions integer check (total_sessions > 0),
  frequency_per_week integer check (frequency_per_week > 0),
  -- Sheet and block of the imported workbook; packages from elsewhere have none.
  source text unique,
  created_at timestamptz not null default now(),
  constraint patient_packages_total_check check ((billing = 'package') = (total_sessions is not null))
);

-- The origin of the agenda appointments: the agenda extends this table through columns
-- or child tables that reference package_sessions.id, never with a parallel table.
create table package_sessions (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references patient_packages (id),
  position integer not null check (position > 0), -- order in the sheet
  session_date date,
  time_text text,
  start_time time, -- Lima time
  therapy text,
  status text not null check (status in ('pending', 'attended', 'missed', 'rescheduled', 'made_up', 'advanced')),
  therapist text,
  professional_id uuid references app_users (id) on delete set null,
  notes text,
  unique (package_id, position)
);
create index package_sessions_professional_date_idx on package_sessions (professional_id, session_date);

-- Append-only: the application never updates or deletes these rows.
-- No foreign key on patient_id, so the history survives the record.
create table patient_changes (
  id bigint generated always as identity primary key,
  patient_id uuid not null,
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  before jsonb, -- null when the record did not exist
  after jsonb not null
);
create index patient_changes_patient_idx on patient_changes (patient_id, changed_at desc);
