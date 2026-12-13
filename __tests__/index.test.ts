import { describe, expect, test } from "vitest";

import * as pure from "../lib/index";
import * as sqlite from "../lib/sqlite";
import * as testing from "../lib/testing";

const names = (module: object): string[] => Object.keys(module).sort();

// The sentinel of the public contract: a name that appears or disappears here is a release
// decision (minor or major), never an accident.
describe("the public API", () => {
  test("sentinel: the pure entry exports exactly its documented names", () => {
    expect(names(pure)).toEqual(
      [
        "buildPrintPack",
        "FIELD_VISIT_METHODS",
        "FIELD_VISIT_REFUSAL_CODES",
        "FIELD_VISIT_TEXTS",
        "FIELD_VISIT_WRITES",
        "FieldVisitError",
        "fieldVisitError",
        "fillText",
        "isFieldVisitError",
        "isRecordRef",
        "isRecordType",
        "LIMITS",
        "mergeFieldVisitTexts",
        "reviveFieldVisitError",
        "sameRef",
      ].sort()
    );
  });

  test("sentinel: the sqlite entry exports exactly its documented names", () => {
    expect(names(sqlite)).toEqual(
      [
        "createFieldVisitService",
        "FIELD_VISIT_MODULE",
        "FIELD_VISIT_SCHEMA_SQL",
        "FIELD_VISIT_SCHEMA_STEPS",
        "FIELD_VISIT_SCHEMA_VERSION",
        "FIELD_VISIT_TABLES",
        "fieldVisitSchemaVersion",
        "migrateFieldVisitSchema",
      ].sort()
    );
  });

  test("sentinel: the testing entry exports exactly its documented names", () => {
    expect(names(testing)).toEqual(["fieldVisitInvariants"]);
  });

  test("the writes are methods, and every method is on the service", () => {
    for (const write of pure.FIELD_VISIT_WRITES)
      expect(pure.FIELD_VISIT_METHODS).toContain(write);
    expect(pure.FIELD_VISIT_METHODS).toEqual([
      "saveDayList",
      "getDayList",
      "findDayList",
      "listDayLists",
      "printPack",
    ]);
  });
});
