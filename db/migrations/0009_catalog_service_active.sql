-- Catalog administration: internal id, activation, short names and change history.
-- Manual down (local/disposable DB only; loses the history, the short names and which services were deactivated):
-- begin;
-- drop table catalog_changes;
-- drop index catalog_categories_name_plain_key;
-- alter table catalog_services drop constraint catalog_services_pkey;
-- alter table catalog_services drop constraint catalog_services_code_key;
-- alter table catalog_services add primary key (code);
-- alter table catalog_services drop column id, drop column active, drop column search_terms;
-- delete from schema_migrations where name = '0009_catalog_service_active.sql';
-- commit;

-- The code becomes an editable unique label, so other records must reference the id.
alter table catalog_services drop constraint catalog_services_pkey;
alter table catalog_services add column id integer generated always as identity primary key;
alter table catalog_services add constraint catalog_services_code_key unique (code);
alter table catalog_services add column active boolean not null default true;
alter table catalog_services add column search_terms text[] not null default '{}';

-- Category names are unique ignoring case and accents.
create unique index catalog_categories_name_plain_key
  on catalog_categories (translate(lower(name), 'áéíóúü', 'aeiouu'));

update catalog_services set search_terms = '{habilidades cognitivas}' where code = 'estimulacioncognitiva';
update catalog_services set search_terms = '{habilidades motrices}' where code = 'estimulacionmotriz';

-- Append-only: the application never updates or deletes these rows.
create table catalog_changes (
  id bigint generated always as identity primary key,
  entity text not null check (entity in ('service', 'category')),
  entity_id integer not null,
  action text not null check (action in ('create', 'update', 'activate', 'deactivate')),
  actor_id text not null check (btrim(actor_id) <> ''),
  changed_at timestamptz not null default now(),
  before jsonb,
  after jsonb not null
);
create index catalog_changes_entity_idx on catalog_changes (entity, entity_id, changed_at desc);
