-- Availability: weekly schedule and enabled services per professional, with change history.
-- Only creates tables; existing data is not modified.
-- Manual down (local/disposable DB only; loses the schedules, the enabled services and their history):
-- begin;
-- drop table availability_changes, professional_services, availability_schedules;
-- delete from schema_migrations where name = '0011_availability.sql';
-- commit;

-- One row per professional with the whole week, so it is replaced in a single statement.
create table availability_schedules (
  professional_id uuid primary key references app_users (id) on delete cascade,
  intervals jsonb not null check (jsonb_typeof(intervals) = 'array'),
  updated_at timestamptz not null default now()
);

-- No foreign key per element: the catalog deactivates services, it never deletes them.
create table professional_services (
  professional_id uuid primary key references app_users (id) on delete cascade,
  service_ids integer[] not null,
  updated_at timestamptz not null default now()
);

-- Append-only: the application never updates or deletes these rows.
-- No foreign key on professional_id, so the history survives the account.
create table availability_changes (
  id bigint generated always as identity primary key,
  professional_id uuid not null,
  entity text not null check (entity in ('schedule', 'services')),
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  before jsonb not null,
  after jsonb not null
);
create index availability_changes_professional_idx on availability_changes (professional_id, changed_at desc);
