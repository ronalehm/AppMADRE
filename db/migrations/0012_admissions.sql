-- Admissions (INC-05): admission route per category, participants per service, admissions and their change history.
-- Does not depend on 0011.
-- Manual down (local/disposable DB only; loses every admission and its history):
-- begin;
-- drop table admission_changes, admission_patients, admissions;
-- alter table catalog_categories drop column admission_route;
-- alter table catalog_services drop column participants;
-- delete from schema_migrations where name = '0012_admissions.sql';
-- commit;

-- A category created later stays 'therapeutic': when in doubt, therapy has to be validated.
alter table catalog_categories
  add column admission_route text not null default 'therapeutic'
  constraint catalog_categories_admission_route_check check (
    admission_route in ('consultation', 'therapeutic', 'direct', 'online')
  );
alter table catalog_services
  add column participants text not null default 'single'
  constraint catalog_services_participants_check check (participants in ('single', 'couple', 'family'));

-- Initial classification, by the numbers assigned in 0010 (not editable from the application).
-- 1 Consulta psicológica
update catalog_categories set admission_route = 'consultation' where number = 1;
-- 2 Psicoterapia, 3 Terapias especializadas, 4 Terapia cognitivo conductual
update catalog_categories set admission_route = 'therapeutic' where number in (2, 3, 4);
-- 5 Estimulación, 7 Otros servicios, 8 Servicios integrales
update catalog_categories set admission_route = 'direct' where number in (5, 7, 8);
-- 6 Atención online
update catalog_categories set admission_route = 'online' where number = 6;

-- 3 consultapareja, 7 psicopareja, 24 onlinepareja
update catalog_services set participants = 'couple' where number in (3, 7, 24);
-- 8 psicofamilia
update catalog_services set participants = 'family' where number = 8;

create table admissions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null constraint admissions_request_id_key unique,
  requested_service_id integer not null references catalog_services (id),
  service_id integer not null references catalog_services (id),
  -- Code and name at registration time: later catalog edits are not retroactive.
  requested_service_label text not null check (btrim(requested_service_label) <> ''),
  service_label text not null check (btrim(service_label) <> ''),
  previously_registered boolean not null,
  therapy_check boolean not null,
  active_treatment boolean,
  last_attention_on date constraint admissions_last_attention_on_check check (last_attention_on >= date '1900-01-01'),
  has_support boolean,
  support_reference text constraint admissions_support_reference_length_check check (
    char_length(support_reference) <= 500 and btrim(support_reference) <> ''
  ),
  indication_valid boolean,
  reason text constraint admissions_reason_length_check check (char_length(reason) <= 500 and btrim(reason) <> ''),
  outcome text not null constraint admissions_outcome_check check (
    outcome in ('enabled', 'prior_consultation', 'no_contract')
  ),
  version integer not null default 1,
  created_by text not null check (btrim(created_by) <> ''),
  created_at timestamptz not null default now(),
  -- "is true" / "is not null": a check that evaluates to null would pass.
  constraint admissions_support_reference_check check ((support_reference is not null) = (has_support is true)),
  constraint admissions_indication_valid_check check (indication_valid is null or has_support is true),
  constraint admissions_prior_consultation_check check (outcome <> 'prior_consultation' or reason is not null),
  constraint admissions_no_contract_check check (outcome <> 'no_contract' or reason is null),
  constraint admissions_enabled_therapy_check check (
    outcome <> 'enabled' or not therapy_check or (indication_valid is true and reason is null)
  ),
  constraint admissions_enabled_direct_check check (outcome <> 'enabled' or therapy_check or reason is not null)
);

create table admission_patients (
  admission_id uuid not null references admissions (id),
  patient_id uuid not null references patients (person_id),
  primary key (admission_id, patient_id)
);
create index admission_patients_patient_idx on admission_patients (patient_id);

-- Append-only: the application never updates or deletes these rows.
create table admission_changes (
  id bigint generated always as identity primary key,
  admission_id uuid not null references admissions (id),
  action text not null check (action in ('create', 'update')),
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  before jsonb,
  after jsonb not null
);
create index admission_changes_admission_idx on admission_changes (admission_id, changed_at desc);
