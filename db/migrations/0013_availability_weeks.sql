-- Availability: schedule per professional and calendar week (draft or submitted), with change history.
-- Only creates tables; existing data is not modified.
-- Manual down (local/disposable DB only; loses the weekly schedules and their history):
-- begin;
-- drop table availability_week_changes, availability_weeks;
-- delete from schema_migrations where name = '0013_availability_weeks.sql';
-- commit;

-- One row per professional and week, identified by its Monday. An empty array means no hours that week.
create table availability_weeks (
  professional_id uuid references app_users (id) on delete cascade,
  week_start date check (extract(isodow from week_start) = 1),
  intervals jsonb not null check (jsonb_typeof(intervals) = 'array'),
  status text not null check (status in ('draft', 'submitted')),
  revision integer not null check (revision > 0),
  submitted_at timestamptz,
  submitted_by text,
  updated_at timestamptz not null default now(),
  primary key (professional_id, week_start),
  check ((status = 'submitted') = (submitted_at is not null)),
  check ((status = 'submitted') = (submitted_by is not null))
);
create index availability_weeks_week_start_idx on availability_weeks (week_start);

-- Append-only: the application never updates or deletes these rows.
-- No foreign key on professional_id, so the history survives the account.
create table availability_week_changes (
  id bigint generated always as identity primary key,
  professional_id uuid not null,
  week_start date not null,
  action text not null check (action in ('draft', 'submit')),
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  -- Null when the week had no record.
  before jsonb,
  after jsonb not null
);
create index availability_week_changes_professional_idx
  on availability_week_changes (professional_id, week_start, changed_at desc);
