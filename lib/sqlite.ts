// The data process's entry: the module's table declarations and migration (a step of the host's
// chain, on @handijitcom/data's module migration) and the service over the host's data context.
// It runs where the database is (Electron's utility process, or Node in a test).
export {
  FIELD_VISIT_MODULE,
  FIELD_VISIT_SCHEMA_SQL,
  FIELD_VISIT_SCHEMA_STEPS,
  FIELD_VISIT_SCHEMA_VERSION,
  fieldVisitSchemaVersion,
  migrateFieldVisitSchema,
} from "./sqlite/schema";
export type { MigrateFieldVisitOptions } from "./sqlite/schema";
export { createFieldVisitService } from "./sqlite/service";
export { FIELD_VISIT_TABLES } from "./sqlite/tables";

export type { FieldVisitServiceOptions } from "./sqlite/context";
export type { FieldVisitService } from "./sqlite/service";
