-- Availability: templates per professional, template chosen for a week and changes to single days.
-- Only creates tables; existing data is not modified.
-- Manual down (local/disposable DB only; loses the templates, the week choices, the day changes and their history):
-- begin;
-- drop table availability_day_changes, availability_week_choices, availability_template_sets;
-- delete from schema_migrations where name = '0015_availability_templates.sql';
-- commit;

-- All three tables are append-only: the application never updates or deletes these rows.
-- The row in force is the one with the highest revision; the others are the history.
-- The primary key rejects two concurrent saves of the same revision.
-- No foreign key on professional_id, so the history survives the account.

-- One row per save, with all the templates of the professional.
create table availability_template_sets (
  professional_id uuid,
  revision integer check (revision > 0),
  templates jsonb not null check (jsonb_typeof(templates) = 'array'),
  principal_id uuid not null,
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  primary key (professional_id, revision)
);

-- Template chosen for one week, identified by its Monday. A null template_id goes back to the principal one.
create table availability_week_choices (
  professional_id uuid,
  week_start date check (extract(isodow from week_start) = 1),
  revision integer check (revision > 0),
  template_id uuid,
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  primary key (professional_id, week_start, revision)
);

-- Hours of one date, Monday to Saturday. Null intervals go back to the template;
-- an empty array means no hours that day.
create table availability_day_changes (
  professional_id uuid,
  day date check (extract(isodow from day) between 1 and 6),
  revision integer check (revision > 0),
  intervals jsonb check (jsonb_typeof(intervals) = 'array'),
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  primary key (professional_id, day, revision)
);
