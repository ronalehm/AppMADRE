-- Catalog codes: own consecutive number and abbreviation for categories and services (000-Abr).
-- The old text code is removed; it stays only in the history recorded here.
-- Manual down (local/disposable DB only). Services created later had no old code and get a generated one.
-- Applying 0010 again after it fails if services or categories were created meanwhile, and repeats its history rows.
-- begin;
-- alter table catalog_services add column code text;
-- update catalog_services as service set code = change.before ->> 'code'
--   from catalog_changes as change
--   where change.actor_id = 'migration-0010' and change.entity = 'service' and change.entity_id = service.id;
-- update catalog_services set code = 'nuevo' || translate(id::text, '0123456789', 'abcdefghij') where code is null;
-- alter table catalog_services alter column code set not null;
-- alter table catalog_services add constraint catalog_services_code_check check (code ~ '^[a-z]+$');
-- alter table catalog_services add constraint catalog_services_code_key unique (code);
-- alter table catalog_services drop column number, drop column abbreviation;
-- alter table catalog_categories drop column number, drop column abbreviation;
-- delete from schema_migrations where name = '0010_catalog_codes.sql';
-- commit;
alter table catalog_categories add column number integer, add column abbreviation text;
alter table catalog_services add column number integer, add column abbreviation text;

with seed (number, abbreviation, name) as (values
  (1, 'Con', 'Consulta psicológica'),
  (2, 'Psi', 'Psicoterapia'),
  (3, 'Esp', 'Terapias especializadas'),
  (4, 'Cog', 'Terapia cognitivo conductual'),
  (5, 'Est', 'Estimulación'),
  (6, 'Onl', 'Atención online'),
  (7, 'Otr', 'Otros servicios'),
  (8, 'Int', 'Servicios integrales')
), previous as (
  select * from catalog_categories
), updated as (
  update catalog_categories as category
  set number = seed.number, abbreviation = seed.abbreviation
  from seed
  where category.name = seed.name
  returning category.*
)
insert into catalog_changes (entity, entity_id, action, actor_id, before, after)
select 'category', updated.id, 'update', 'migration-0010', to_jsonb(previous), to_jsonb(updated)
from updated join previous on previous.id = updated.id;

with seed (number, abbreviation, code) as (values
  (1, 'ConNin', 'consultamenor'),
  (2, 'ConAdu', 'consultaadulto'),
  (3, 'ConPar', 'consultapareja'),
  (4, 'PsiInf', 'psicoinfantil'),
  (5, 'PsiAdo', 'psicoadolescente'),
  (6, 'PsiAdu', 'psicoadulto'),
  (7, 'PsiPar', 'psicopareja'),
  (8, 'PsiFam', 'psicofamilia'),
  (9, 'EspCon', 'conducta'),
  (10, 'EspAte', 'atencion'),
  (11, 'EspEmo', 'emocional'),
  (12, 'EspSoc', 'sociales'),
  (13, 'EspCom', 'comunicativas'),
  (14, 'EspMot', 'psicomotriz'),
  (15, 'EspGru', 'grupal'),
  (16, 'CogNin', 'cognitivomenor'),
  (17, 'CogAdu', 'cognitivoadulto'),
  (18, 'EstCog', 'estimulacioncognitiva'),
  (19, 'EstMot', 'estimulacionmotriz'),
  (20, 'EstLen', 'estimulacionlenguaje'),
  (21, 'EstSoc', 'estimulacionemocional'),
  (22, 'OnlNin', 'onlinemenor'),
  (23, 'OnlAdu', 'onlineadulto'),
  (24, 'OnlPar', 'onlinepareja'),
  (25, 'OtrPad', 'orientapadres'),
  (26, 'OtrTal', 'taller'),
  (27, 'IntNin', 'integralmenor'),
  (28, 'IntAdu', 'integraladulto'),
  (29, 'IntAre', 'integralarea'),
  (30, 'IntEvo', 'informeevolutivo'),
  (31, 'IntCns', 'constancia'),
  (32, 'IntVis', 'visitacolegio')
), previous as (
  select * from catalog_services
), updated as (
  update catalog_services as service
  set number = seed.number, abbreviation = seed.abbreviation
  from seed
  where service.code = seed.code
  returning service.*
)
insert into catalog_changes (entity, entity_id, action, actor_id, before, after)
select 'service', updated.id, 'update', 'migration-0010', to_jsonb(previous), to_jsonb(updated) - 'code'
from updated join previous on previous.id = updated.id;

-- A row missing from the lists above has no number: this fails the whole migration before `code` is dropped.
alter table catalog_categories
  alter column number set not null,
  alter column abbreviation set not null,
  add constraint catalog_categories_number_key unique (number),
  add constraint catalog_categories_number_check check (number > 0),
  add constraint catalog_categories_abbreviation_check check (abbreviation ~ '^[A-Z][a-z]{2}$');
alter table catalog_services
  alter column number set not null,
  alter column abbreviation set not null,
  add constraint catalog_services_number_key unique (number),
  add constraint catalog_services_number_check check (number > 0),
  add constraint catalog_services_abbreviation_check check (abbreviation ~ '^[A-Z][a-z]{2}[A-Z][a-z]{2}$');

alter table catalog_services drop column code;
