import { DatabaseSync } from "node:sqlite";

import { migrateDataTables } from "@handijitcom/data/sqlite";
import { describe, expect, test } from "vitest";

import {
  FIELD_VISIT_MODULE,
  FIELD_VISIT_SCHEMA_STEPS,
  FIELD_VISIT_SCHEMA_VERSION,
  FIELD_VISIT_TABLES,
  fieldVisitSchemaVersion,
  migrateFieldVisitSchema,
} from "../../lib/sqlite";

const tables = (db: DatabaseSync): string[] =>
  (
    db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'fieldvisit_%' ORDER BY name"
      )
      .all() as { name: string }[]
  ).map((row) => row.name);

describe("the schema", () => {
  test("makes the day list table in one step, once", () => {
    const db = new DatabaseSync(":memory:");
    migrateDataTables(db);
    expect(fieldVisitSchemaVersion(db)).toBe(0);
    expect(migrateFieldVisitSchema(db)).toEqual({ from: 0, to: 1 });
    expect(migrateFieldVisitSchema(db)).toEqual({ from: 1, to: 1 });
    expect(fieldVisitSchemaVersion(db)).toBe(FIELD_VISIT_SCHEMA_VERSION);
    expect(FIELD_VISIT_SCHEMA_STEPS).toHaveLength(1);
    expect(tables(db)).toEqual(["fieldvisit_day_list", "fieldvisit_schema"]);
  });

  test("runs in the host's transaction helper", () => {
    const db = new DatabaseSync(":memory:");
    migrateDataTables(db);
    let used = 0;
    migrateFieldVisitSchema(db, {
      transaction: (work) => {
        used++;
        db.exec("BEGIN");
        try {
          const result = work();
          db.exec("COMMIT");
          return result;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
    });
    expect(used).toBe(1);
    expect(fieldVisitSchemaVersion(db)).toBe(1);
  });

  test("the declarations match the table the step makes", () => {
    const db = new DatabaseSync(":memory:");
    migrateDataTables(db);
    migrateFieldVisitSchema(db);
    const columns = (
      db.prepare("PRAGMA table_info(fieldvisit_day_list)").all() as {
        name: string;
      }[]
    ).map((row) => row.name);
    for (const column of Object.keys(FIELD_VISIT_TABLES.dayList.columns))
      expect(columns).toContain(column);
  });

  test("is a module of an engine's chain: its name, layer, tables and steps, after nothing", () => {
    expect(FIELD_VISIT_MODULE).toEqual({
      name: "fieldvisit",
      layer: "domain",
      tables: [FIELD_VISIT_TABLES.dayList, FIELD_VISIT_TABLES.schema],
      steps: FIELD_VISIT_SCHEMA_STEPS,
      after: [],
    });
    expect(Object.isFrozen(FIELD_VISIT_MODULE)).toBe(true);
  });
});
