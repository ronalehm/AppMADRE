import "server-only";
import { getDb } from "@/lib/db";
import {
  admissionRowSchema,
  catalogRowSchema,
  categoryRowSchema,
  changeRowSchema,
  managedRowSchema,
} from "../schemas/catalog.schema";
import type {
  CatalogCategory,
  CatalogChange,
  CatalogEntity,
  CatalogService,
  CategoryInput,
  ManagedService,
  ServiceInput,
  ServiceUpdate,
} from "../types/catalog.types";

// An error the user can act on; `field` names the input it belongs to.
export class CatalogError extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = "CatalogError";
  }
}

const DUPLICATE_CATEGORY = ["Ya existe una categoría con ese nombre.", "name"] as const;
const CONSTRAINT_ERRORS: Record<string, readonly [string, string]> = {
  catalog_categories_name_key: DUPLICATE_CATEGORY,
  catalog_categories_name_plain_key: DUPLICATE_CATEGORY,
  catalog_services_category_id_fkey: ["Esa categoría no existe.", "categoryId"],
};

// Each write is a single statement, so the change and its history are saved together or not at all.
async function write(statement: PromiseLike<unknown>): Promise<unknown[]> {
  try {
    return (await statement) as unknown[];
  } catch (error) {
    const constraint = (error as { constraint?: string }).constraint;
    const known = constraint ? CONSTRAINT_ERRORS[constraint] : undefined;
    if (known) throw new CatalogError(...known);
    throw error;
  }
}

// Two simultaneous creations compute the same number and position; the second one runs again.
async function create(statement: () => PromiseLike<unknown>): Promise<void> {
  try {
    await write(statement());
  } catch (error) {
    const { constraint = "" } = error as { constraint?: string };
    if (!/_(number|sort_order)_key$/.test(constraint)) throw error;
    await write(statement());
  }
}

function assertFound(rows: unknown[]) {
  if (rows.length === 0) throw new CatalogError("No se encontró el registro. Actualiza la página.");
}

// One invalid row fails the whole read: prices are never shown partially.
export async function listCatalogServices(): Promise<CatalogService[]> {
  const sql = getDb();
  const rows = await sql`
    select service.id, service.number, service.abbreviation, category.name as category,
           category.number as category_number, category.abbreviation as category_abbreviation,
           service.name, service.billing, service.price, service.included_sessions, service.scope
    from catalog_services as service
    join catalog_categories as category on category.id = service.category_id
    where service.active
    order by category.sort_order, service.sort_order
  `;

  return catalogRowSchema.array().parse(rows);
}

// The same active services as the public list, with what decides the admission questions.
export async function listAdmissionCatalog() {
  const sql = getDb();
  const rows = await sql`
    select service.id, service.number, service.abbreviation, category.name as category,
           category.number as category_number, category.abbreviation as category_abbreviation,
           service.name, service.billing, service.price, service.included_sessions, service.scope,
           category.admission_route, service.participants
    from catalog_services as service
    join catalog_categories as category on category.id = service.category_id
    where service.active
    order by category.sort_order, service.sort_order
  `;

  return admissionRowSchema.array().parse(rows);
}

export async function listManagedServices(): Promise<ManagedService[]> {
  const sql = getDb();
  const rows = await sql`
    select service.id, service.category_id, service.active, service.number, service.abbreviation,
           category.name as category, category.number as category_number,
           category.abbreviation as category_abbreviation, service.name, service.billing, service.price, service.included_sessions, service.scope
    from catalog_services as service
    join catalog_categories as category on category.id = service.category_id
    order by category.sort_order, service.sort_order
  `;

  return managedRowSchema.array().parse(rows);
}

export async function listCategories(): Promise<CatalogCategory[]> {
  const sql = getDb();
  const rows = await sql`select id, number, abbreviation, name from catalog_categories order by sort_order`;

  return categoryRowSchema.array().parse(rows);
}

export async function createService(input: ServiceInput, actorId: string): Promise<void> {
  const sql = getDb();
  await create(
    () => sql`
    with created as (
      insert into catalog_services (number, abbreviation, category_id, name, billing, price, scope, sort_order)
      select coalesce(max(number), 0) + 1, ${input.abbreviation}, ${input.categoryId}, ${input.name}, ${input.billing},
             ${input.priceCents}::numeric / 100, ${input.scope},
             coalesce(max(sort_order), 0) + 1
      from catalog_services
      returning *
    )
    insert into catalog_changes (entity, entity_id, action, actor_id, after)
    select 'service', created.id, 'create', ${actorId}, to_jsonb(created)
    from created
    returning entity_id
  `,
  );
}

// `for update` makes the recorded "before" the value this change really replaced.
export async function updateService(id: number, input: ServiceUpdate, actorId: string): Promise<void> {
  const sql = getDb();
  const rows = await write(sql`
    with previous as (
      select * from catalog_services where id = ${id} for update
    ), updated as (
      update catalog_services as service
      set abbreviation = ${input.abbreviation}, category_id = ${input.categoryId}, name = ${input.name},
          price = ${input.priceCents}::numeric / 100, scope = ${input.scope}
      from previous
      where service.id = previous.id
      returning service.*
    )
    insert into catalog_changes (entity, entity_id, action, actor_id, before, after)
    select 'service', updated.id, 'update', ${actorId}, to_jsonb(previous), to_jsonb(updated)
    from updated join previous on previous.id = updated.id
    returning entity_id
  `);
  assertFound(rows);
}

// Asking for the current state changes nothing and records nothing.
export async function setServiceActive(id: number, active: boolean, actorId: string): Promise<void> {
  const sql = getDb();
  const rows = await write(sql`
    with target as (
      select id from catalog_services where id = ${id}
    ), updated as (
      update catalog_services set active = ${active}
      where id = ${id} and active <> ${active}
      returning *
    ), logged as (
      insert into catalog_changes (entity, entity_id, action, actor_id, before, after)
      select 'service', updated.id, ${active ? "activate" : "deactivate"}, ${actorId},
             jsonb_set(to_jsonb(updated), '{active}', to_jsonb(not updated.active)), to_jsonb(updated)
      from updated
    )
    select id as entity_id from target
  `);
  assertFound(rows);
}

export async function createCategory(input: CategoryInput, actorId: string): Promise<void> {
  const sql = getDb();
  await create(
    () => sql`
    with created as (
      insert into catalog_categories (number, abbreviation, name, sort_order)
      select coalesce(max(number), 0) + 1, ${input.abbreviation}, ${input.name}, coalesce(max(sort_order), 0) + 1
      from catalog_categories
      returning *
    )
    insert into catalog_changes (entity, entity_id, action, actor_id, after)
    select 'category', created.id, 'create', ${actorId}, to_jsonb(created)
    from created
    returning entity_id
  `,
  );
}

export async function renameCategory(id: number, input: CategoryInput, actorId: string): Promise<void> {
  const sql = getDb();
  const rows = await write(sql`
    with previous as (
      select * from catalog_categories where id = ${id} for update
    ), updated as (
      update catalog_categories as category
      set name = ${input.name}, abbreviation = ${input.abbreviation}
      from previous
      where category.id = previous.id
      returning category.*
    )
    insert into catalog_changes (entity, entity_id, action, actor_id, before, after)
    select 'category', updated.id, 'update', ${actorId}, to_jsonb(previous), to_jsonb(updated)
    from updated join previous on previous.id = updated.id
    returning entity_id
  `);
  assertFound(rows);
}

// The last 50 changes of one service or category, newest first. `actor_id` is the app_users id.
export async function listCatalogChanges(entity: CatalogEntity, id: number): Promise<CatalogChange[]> {
  const sql = getDb();
  const rows = await sql`
    select change.id, change.changed_at, change.action, change.actor_id, change.before, change.after,
           person.first_name, person.last_name, person.email,
           (select name from catalog_categories where id = (change.before ->> 'category_id')::integer) as before_category,
           (select name from catalog_categories where id = (change.after ->> 'category_id')::integer) as after_category
    from catalog_changes as change
    left join app_users as person on person.id::text = change.actor_id
    where change.entity = ${entity} and change.entity_id = ${id}
    order by change.changed_at desc, change.id desc
    limit 50
  `;

  return changeRowSchema.array().parse(rows);
}
