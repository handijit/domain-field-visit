import { defineTable, schemaTable } from "@handijitcom/data";

const PREFIX = "fieldvisit_";

// The module's tables as `@handijitcom/data`'s table registry knows them (ORTAK §2): each one's
// class and its columns with their types. The store, the sync and the export archive read these
// declarations; `FIELD_VISIT_SCHEMA_SQL` makes the same tables.

const dayList = defineTable({
  name: "fieldvisit_day_list",
  prefix: PREFIX,
  class: "main",
  columns: {
    resource_type: { type: "text", specName: "kaynak" },
    resource_id: { type: "id", specName: "kaynak" },
    resource_name: { type: "text" },
    resource_name_sort: { type: "text" },
    day: { type: "date", specName: "gun" },
    jobs: { type: "json", specName: "isler" },
    note: { type: "text", specName: "not" },
  },
  description:
    "A resource's ordered jobs for a company day (gün iş listesi): each job's reference, planned start and end, note; one live list per resource and day.",
});

/** Every table of the module. */
const FIELD_VISIT_TABLES = Object.freeze({
  dayList,
  schema: schemaTable(PREFIX),
});

export { FIELD_VISIT_TABLES };
