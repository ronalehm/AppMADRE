-- Initial catalog: price list v0.3 (09), sections 2 and 5. Prices are in PEN and include IGV.
-- Manual down (local/disposable DB only):
-- begin;
-- drop table catalog_services, catalog_categories;
-- delete from schema_migrations where name = '0008_catalog_services.sql';
-- commit;
create table catalog_categories (
  id integer generated always as identity primary key,
  name text not null check (btrim(name) <> ''),
  sort_order integer not null unique
);
create unique index catalog_categories_name_key on catalog_categories (lower(name));

create table catalog_services (
  code text primary key check (code ~ '^[a-z]+$'),
  category_id integer not null references catalog_categories (id),
  name text not null check (btrim(name) <> ''),
  billing text not null check (billing in ('per_session', 'fixed_total')),
  price numeric(10,2) not null check (price > 0),
  included_sessions integer check (included_sessions > 0),
  scope text,
  sort_order integer not null unique,
  check (included_sessions is null or billing = 'fixed_total')
);

insert into catalog_categories (name, sort_order) values
  ('Consulta psicológica', 1),
  ('Psicoterapia', 2),
  ('Terapias especializadas', 3),
  ('Terapia cognitivo conductual', 4),
  ('Estimulación', 5),
  ('Atención online', 6),
  ('Otros servicios', 7),
  ('Servicios integrales', 8);

-- The left join makes a misspelled category fail on the not-null column instead of dropping the row.
insert into catalog_services (code, category_id, name, billing, price, included_sessions, scope, sort_order)
select seed.code, category.id, seed.name, seed.billing, seed.price, seed.included_sessions, seed.scope, seed.sort_order
from (values
  ('consultamenor', 'Consulta psicológica', 'Niños y adolescentes', 'per_session', 50.00, null::integer, null::text, 1),
  ('consultaadulto', 'Consulta psicológica', 'Adultos', 'per_session', 60.00, null, null, 2),
  ('consultapareja', 'Consulta psicológica', 'Pareja', 'per_session', 70.00, null, null, 3),
  ('psicoinfantil', 'Psicoterapia', 'Infantil', 'per_session', 50.00, null, null, 4),
  ('psicoadolescente', 'Psicoterapia', 'Adolescentes', 'per_session', 50.00, null, null, 5),
  ('psicoadulto', 'Psicoterapia', 'Adultos', 'per_session', 60.00, null, null, 6),
  ('psicopareja', 'Psicoterapia', 'Pareja', 'per_session', 70.00, null, null, 7),
  ('psicofamilia', 'Psicoterapia', 'Familia', 'per_session', 80.00, null, null, 8),
  ('conducta', 'Terapias especializadas', 'Conducta', 'per_session', 50.00, null, null, 9),
  ('atencion', 'Terapias especializadas', 'Atención y concentración', 'per_session', 50.00, null, null, 10),
  ('emocional', 'Terapias especializadas', 'Emocional', 'per_session', 50.00, null, null, 11),
  ('sociales', 'Terapias especializadas', 'Habilidades sociales', 'per_session', 50.00, null, null, 12),
  ('comunicativas', 'Terapias especializadas', 'Habilidades comunicativas', 'per_session', 50.00, null, null, 13),
  ('psicomotriz', 'Terapias especializadas', 'Psicomotriz', 'per_session', 50.00, null, null, 14),
  ('grupal', 'Terapias especializadas', 'Grupal', 'per_session', 50.00, null, null, 15),
  ('cognitivomenor', 'Terapia cognitivo conductual', 'Niños y adolescentes', 'per_session', 50.00, null, null, 16),
  ('cognitivoadulto', 'Terapia cognitivo conductual', 'Adultos', 'per_session', 60.00, null, null, 17),
  ('estimulacioncognitiva', 'Estimulación', 'Cognitiva', 'per_session', 40.00, null, null, 18),
  ('estimulacionmotriz', 'Estimulación', 'Psicomotriz', 'per_session', 40.00, null, null, 19),
  ('estimulacionlenguaje', 'Estimulación', 'De lenguaje', 'per_session', 40.00, null, null, 20),
  ('estimulacionemocional', 'Estimulación', 'Socioemocional y afectiva', 'per_session', 40.00, null, null, 21),
  ('onlinemenor', 'Atención online', 'Niños y adolescentes', 'per_session', 40.00, null, null, 22),
  ('onlineadulto', 'Atención online', 'Adultos', 'per_session', 50.00, null, null, 23),
  ('onlinepareja', 'Atención online', 'Pareja', 'per_session', 60.00, null, null, 24),
  ('orientapadres', 'Otros servicios', 'Orientación para padres', 'per_session', 60.00, null, null, 25),
  ('taller', 'Otros servicios', 'Talleres', 'per_session', 40.00, null, null, 26),
  ('integralmenor', 'Servicios integrales', 'Evaluación e informe psicológico para niños y adolescentes', 'fixed_total', 500.00, 6, '6 sesiones', 27),
  ('integraladulto', 'Servicios integrales', 'Evaluación e informe psicológico para adultos', 'fixed_total', 500.00, 5, '5 sesiones', 28),
  ('integralarea', 'Servicios integrales', 'Evaluación e informe psicológico por un área', 'fixed_total', 250.00, 3, '3 sesiones', 29),
  ('informeevolutivo', 'Servicios integrales', 'Informe evolutivo', 'fixed_total', 350.00, null, 'Entrega en 3 días hábiles después del pago', 30),
  ('constancia', 'Servicios integrales', 'Constancia de asistencia psicológica', 'fixed_total', 50.00, null, 'Entrega al siguiente día útil', 31),
  ('visitacolegio', 'Servicios integrales', 'Visita al colegio o institución educativa', 'fixed_total', 70.00, null, 'Una visita de 60 minutos', 32)
) as seed (code, category, name, billing, price, included_sessions, scope, sort_order)
left join catalog_categories as category on category.name = seed.category;
