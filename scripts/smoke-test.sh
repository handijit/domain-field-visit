#!/bin/sh
# The gate measures the source; this measures the tarball a consumer installs. It packs the built
# package, installs the tarball into an empty project with its peers from npm, loads every entry
# by its published name as an ES module and as CommonJS, and runs real work through each: a
# migrated file where a technician's day list is saved, a second one for the day refused with its
# reason, the day's field forms printed, and the invariants hold.
# Run it after `npm run build`. Network access is needed for the peers.
set -e

ROOT="$(pwd)"
TARBALL="$ROOT/$(npm pack --silent | tail -n 1)"

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"; rm -f "$TARBALL"' EXIT
cd "$WORK"
npm init -y >/dev/null
npm install --ignore-scripts --no-audit --no-fund --loglevel=error \
  "$TARBALL" "@handijitcom/data@^2.1.0" "@handijitcom/date@^1.0.0" \
  "@handijitcom/decimal@^1.0.0" "@handijitcom/tr@^1.1.0"

cat > esm.mjs <<'JS'
import { DatabaseSync } from "node:sqlite";

import { createDataContext, migrateDataTables } from "@handijitcom/data/sqlite";
import { isFieldVisitError } from "@handijitcom/domain-field-visit";
import { createFieldVisitService, FIELD_VISIT_MODULE, migrateFieldVisitSchema } from "@handijitcom/domain-field-visit/sqlite";
import { fieldVisitInvariants } from "@handijitcom/domain-field-visit/testing";

const db = new DatabaseSync(":memory:");
migrateDataTables(db);
migrateFieldVisitSchema(db);
const field = createFieldVisitService(createDataContext(db));
const tech = { type: "scheduling.resource", id: "0190f2a3-7b4c-7d5e-8f60-000000000a01" };
const job = { type: "workorder.work_order", id: "0190f2a3-7b4c-7d5e-8f60-000000000b01" };
const input = { version: null, resource: tech, resourceName: "Ali Usta", day: "2026-11-13", jobs: [{ job, start: "09:00" }] };
const list = field.saveDayList(input);
let reason;
try {
  field.saveDayList(input);
} catch (error) {
  if (isFieldVisitError(error)) reason = error.details.reason;
}
const pack = field.printPack(list.id, [{ job, number: "İE-1", customer: { name: "Ayşe" }, object: { name: "Kombi" } }]);
if (
  reason !== "exists" ||
  pack.dayLabel !== "13.11.2026 Cuma" ||
  pack.list[0].objectName !== "Kombi" ||
  FIELD_VISIT_MODULE.name !== "fieldvisit" ||
  fieldVisitInvariants(db).length !== 0
)
  throw new Error("ESM: the entries do not work together");
console.log("@handijitcom/domain-field-visit and its /sqlite, /testing entries: ESM OK");
JS

cat > cjs.cjs <<'JS'
const { DatabaseSync } = require("node:sqlite");

const { migrateDataTables } = require("@handijitcom/data/sqlite");
const { FieldVisitError, isRecordRef } = require("@handijitcom/domain-field-visit");
const { migrateFieldVisitSchema, FIELD_VISIT_SCHEMA_VERSION } = require("@handijitcom/domain-field-visit/sqlite");
const { fieldVisitInvariants } = require("@handijitcom/domain-field-visit/testing");

if (new FieldVisitError("x", "CONFLICT").name !== "FieldVisitError" || isRecordRef({ type: "a.b", id: "x" }))
  throw new Error("CJS: the pure entry is broken");
const db = new DatabaseSync(":memory:");
migrateDataTables(db);
if (migrateFieldVisitSchema(db).to !== FIELD_VISIT_SCHEMA_VERSION || fieldVisitInvariants(db).length !== 0)
  throw new Error("CJS: the sqlite or testing entry is broken");
console.log("@handijitcom/domain-field-visit and its /sqlite, /testing entries: CJS OK");
JS

node esm.mjs
node cjs.cjs
