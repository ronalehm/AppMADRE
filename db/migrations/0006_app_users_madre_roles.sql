-- Manual down (local/disposable DB only; revert code reading these values first).
-- First check that this returns no rows:
--   select id from app_users where role in ('psychologist', 'reception');
-- begin;
-- alter table app_users drop constraint app_users_role_check;
-- alter table app_users add constraint app_users_role_check check (role in ('user', 'admin', 'superadmin'));
-- alter table app_users drop column is_psychologist;
-- delete from schema_migrations where name = '0006_app_users_madre_roles.sql';
-- commit;
alter table app_users drop constraint app_users_role_check;
alter table app_users add constraint app_users_role_check
  check (role in ('user', 'psychologist', 'reception', 'admin', 'superadmin'));
alter table app_users add column is_psychologist boolean not null default false;
