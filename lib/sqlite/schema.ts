import {
  COMMON_COLUMNS_SQL,
  migrateModule,
  moduleSchemaVersion,
} from "@handijitcom/data/sqlite";
import type {
  ModuleStep,
  SqlConnection,
  Transaction,
} from "@handijitcom/data/sqlite";

import { FIELD_VISIT_TABLES } from "./tables";

/**
 * The module's table (declared in `FIELD_VISIT_TABLES`), in one step: the first version.
 *
 * - A main table with the common columns: a UUIDv7 `id`, `version`, ISO 8601 `created_at` and
 *   `updated_at`, `deleted_at`.
 * - The resource and a day list's jobs are polymorphic references (`<role>_type` +
 *   `<role>_id`, ORTAK §2): the module serves the engines' resources (`scheduling.resource`,
 *   `employee.staff`) and jobs (`workorder.work_order`) without depending on their owners.
 * - A day list's jobs are one JSON array in the day's order: reordering is one write of one
 *   record, and two files merge a list as a whole rather than mixing two orders.
 * - `resource_name_sort` is the name's Turkish sort key (`@handijitcom/tr`'s `sortKeyTr`): the
 *   lists of a day come in the resources' Turkish order.
 * - One live list per resource and day.
 */
const FIELD_VISIT_SCHEMA_SQL = `
CREATE TABLE fieldvisit_day_list (
  ${COMMON_COLUMNS_SQL},
  resource_type TEXT NOT NULL CHECK (length(resource_type) BETWEEN 3 AND 64),
  resource_id TEXT NOT NULL CHECK (length(resource_id) = 36),
  resource_name TEXT NOT NULL DEFAULT '',
  resource_name_sort TEXT NOT NULL DEFAULT '',
  day TEXT NOT NULL CHECK (length(day) = 10),
  jobs TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(jobs) AND json_type(jobs) = 'array'),
  note TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX fieldvisit_day_list_resource_day_idx ON fieldvisit_day_list (resource_type, resource_id, day) WHERE deleted_at IS NULL;
CREATE INDEX fieldvisit_day_list_day_idx ON fieldvisit_day_list (day, resource_name_sort, id) WHERE deleted_at IS NULL;
`;

/** The steps, in order: step `n` takes the tables from version `n - 1` to `n`. */
const FIELD_VISIT_SCHEMA_STEPS: readonly ModuleStep[] = Object.freeze([
  FIELD_VISIT_SCHEMA_SQL,
]);

/** The version this package's service expects. */
const FIELD_VISIT_SCHEMA_VERSION = FIELD_VISIT_SCHEMA_STEPS.length;

/** Options of `migrateFieldVisitSchema`. */
type MigrateFieldVisitOptions = {
  /** The host's transaction helper; default savepoints, which nest in the host's transaction. */
  transaction?: Transaction;
};

/**
 * Brings the module's tables to `FIELD_VISIT_SCHEMA_VERSION` with `@handijitcom/data`'s module
 * migration (`migrateModule`, version in `fieldvisit_schema`), inside one transaction.
 * Idempotent. Call it after `migrateDataTables`. A database newer than this package throws data's
 * `SchemaTooNewError` instead of being changed.
 */
const migrateFieldVisitSchema = (
  db: SqlConnection,
  { transaction }: MigrateFieldVisitOptions = {}
): { from: number; to: number } =>
  migrateModule(db, {
    name: "fieldvisit",
    steps: FIELD_VISIT_SCHEMA_STEPS,
    ...(transaction === undefined ? {} : { transaction }),
  });

/**
 * The module as an engine's migration chain takes it (`@handijitcom/engine-kit`'s
 * `defineEngineModule`): its name, layer, tables and steps. It references no other package's
 * table (the resource and the jobs are polymorphic), so it comes after nothing but data.
 * `fieldvisit_schema`, the version table, is among the tables.
 */
const FIELD_VISIT_MODULE = Object.freeze({
  name: "fieldvisit",
  layer: "domain",
  tables: Object.freeze(Object.values(FIELD_VISIT_TABLES)),
  steps: FIELD_VISIT_SCHEMA_STEPS,
  after: Object.freeze([]),
} as const);

/** The version of the module's tables in `db` (0: none). Reads only. */
const fieldVisitSchemaVersion = (db: SqlConnection): number =>
  moduleSchemaVersion(db, "fieldvisit");

export {
  FIELD_VISIT_MODULE,
  FIELD_VISIT_SCHEMA_SQL,
  FIELD_VISIT_SCHEMA_STEPS,
  FIELD_VISIT_SCHEMA_VERSION,
  fieldVisitSchemaVersion,
  migrateFieldVisitSchema,
};
export type { MigrateFieldVisitOptions };
