import { DatabaseSync } from "node:sqlite";

import { createDataContext, migrateDataTables } from "@handijitcom/data/sqlite";
import type { DataContext } from "@handijitcom/data/sqlite";

import type { FieldVisitEvent, RecordRef } from "../../lib";
import {
  createFieldVisitService,
  migrateFieldVisitSchema,
} from "../../lib/sqlite";
import type {
  FieldVisitService,
  FieldVisitServiceOptions,
} from "../../lib/sqlite";

/** A UUIDv7-shaped id ending in `n`. */
const uid = (n: number): string =>
  `0190f2a3-7b4c-7d5e-8f60-${n.toString(16).padStart(12, "0")}`;

/** A technician (`scheduling.resource`). */
const tech = (n: number): RecordRef => ({
  type: "scheduling.resource",
  id: uid(0xa00 + n),
});
/** A work order (`workorder.work_order`). */
const job = (n: number): RecordRef => ({
  type: "workorder.work_order",
  id: uid(0xb00 + n),
});
/** An object (`asset.object`). */
const object = (n: number): RecordRef => ({
  type: "asset.object",
  id: uid(0xc00 + n),
});

/** A fresh database with data's and the module's tables. */
const openDb = (): DatabaseSync => {
  const db = new DatabaseSync(":memory:");
  migrateDataTables(db);
  migrateFieldVisitSchema(db);
  return db;
};

type TestWorld = {
  db: DatabaseSync;
  data: DataContext;
  field: FieldVisitService;
  events: FieldVisitEvent[];
  close: () => void;
};

/** A database, its data context and the service, with the events it told. */
const openWorld = (
  options: Omit<FieldVisitServiceOptions, "onEvent"> = {}
): TestWorld => {
  const db = openDb();
  const data = createDataContext(db);
  const events: FieldVisitEvent[] = [];
  return {
    db,
    data,
    field: createFieldVisitService(data, {
      ...options,
      onEvent: (event) => events.push(event),
    }),
    events,
    close: () => db.close(),
  };
};

export { job, object, openDb, openWorld, tech, uid };
export type { TestWorld };
