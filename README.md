# @handijitcom/domain-field-visit

> Formerly `@handijit/domain-field-visit` 0.1.1 (unpublished); see [Migrating](#migrating-from-handijitdomain-field-visit).

[![npm version](https://img.shields.io/npm/v/@handijitcom/domain-field-visit.svg)](https://www.npmjs.com/package/@handijitcom/domain-field-visit)
[![license](https://img.shields.io/npm/l/@handijitcom/domain-field-visit.svg)](./LICENSE)

Field work of Han Dijit desktop programs (the service engine's `field` module: Teknik Servis,
Beyaz Eşya, Kombi and Klima Servis), in plain TypeScript on `@handijitcom/data`'s contract layer:
a resource's **day list** (the ordered jobs of a technician, crew or vehicle for a company day,
with planned start and end times and a note per job) behind `field.dayList`, and the **print
data of the day's field forms** behind `field.printPack`: the job list and, per job, the
customer, the object, the complaint, the previous intervention, the location note and photo,
the fault code's causes, the form fields with last time's value, the checklist and the
signature area.

- **On the data contract (ORTAK §2–§7).** One `fieldvisit_` table declared with its class,
  UUIDv7 keys, `version`, ISO 8601 times and soft deletes, written through data's record store
  and journal (data's undo takes a save back). One live list per resource and day.
- **No dependency on the engine's owners.** The resource (`scheduling.resource`,
  `employee.staff`) and the jobs (`workorder.work_order`) are polymorphic references.
- **Turkish order.** The lists of a day come by the resource name's `sortKeyTr`.
- **Refusals in ORTAK §10's codes** with the refusal in `details.reason`.
- **Print data, not a layout.** The engine's `field-form` template lays the data out
  (`@handijitcom/doc-template`, `document-theme`'s look); this package checks and orders it.

## Table of contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Tables](#tables)
- [API reference](#api-reference)
- [Events](#events)
- [Semantics](#semantics)
- [Errors](#errors)
- [Contributing](#contributing)
- [Releasing](#releasing)
- [Migrating from @handijit/domain-field-visit](#migrating-from-handijitdomain-field-visit)
- [License](#license)

## Requirements

- Node.js 24 or later (`node:sqlite`), or Electron's utility process.
- Peers: `@handijitcom/data` ^2.1, `@handijitcom/date` ^1, `@handijitcom/tr` ^1.1.

## Installation

```sh
npm install @handijitcom/domain-field-visit
```

## Quick start

```ts
import { DatabaseSync } from "node:sqlite";

import { createDataContext, migrateDataTables } from "@handijitcom/data/sqlite";
import {
  createFieldVisitService,
  migrateFieldVisitSchema,
} from "@handijitcom/domain-field-visit/sqlite";

const db = new DatabaseSync(":memory:");
migrateDataTables(db);
migrateFieldVisitSchema(db);
const field = createFieldVisitService(createDataContext(db));

const tech = {
  type: "scheduling.resource",
  id: "0190f2a3-7b4c-7d5e-8f60-000000000a01",
};
const job = {
  type: "workorder.work_order",
  id: "0190f2a3-7b4c-7d5e-8f60-000000000b01",
};
const list = field.saveDayList({
  version: null,
  resource: tech,
  resourceName: "Ali Usta",
  day: "2026-11-13",
  jobs: [{ job, start: "09:00", end: "10:30" }],
});
const pack = field.printPack(list.id, [
  {
    job,
    number: "İE-2026-0042",
    customer: { name: "Ayşe Yılmaz", address: "Moda Cad. 5, Kadıköy" },
    object: { name: "Kombi", serial: "SN-1" },
    complaint: "Petek ısınmıyor",
  },
]);
field.findDayList(tech, "2026-11-13"); // field.dayList
pack.dayLabel; // "13.11.2026 Cuma"
```

## Tables

One schema step (`FIELD_VISIT_SCHEMA_SQL`, version in `fieldvisit_schema`), after nothing but
data (`FIELD_VISIT_MODULE` for an engine's chain).

| Table                 | Class | What                                                                                     |
| --------------------- | ----- | ---------------------------------------------------------------------------------------- |
| `fieldvisit_day_list` | main  | A resource's day: its name and sort key, the day, the jobs (JSON, in order) and the note |

## API reference

### Pure (`@handijitcom/domain-field-visit`)

- `buildPrintPack(dayList, jobs, texts?)`: the print data of a day list's field forms.
- `isRecordRef`, `isRecordType`, `sameRef`: polymorphic references.
- `FIELD_VISIT_TEXTS`, `mergeFieldVisitTexts`, `fillText`: every sentence, replaceable.
- `FieldVisitError`, `fieldVisitError`, `isFieldVisitError`, `reviveFieldVisitError`,
  `FIELD_VISIT_REFUSAL_CODES`: the refusal.
- `FIELD_VISIT_METHODS`, `FIELD_VISIT_WRITES`: the bridge's method list; `LIMITS`.

### SQLite (`@handijitcom/domain-field-visit/sqlite`)

- `migrateFieldVisitSchema(db, { transaction? })`, `fieldVisitSchemaVersion(db)`,
  `FIELD_VISIT_SCHEMA_SQL`, `FIELD_VISIT_SCHEMA_STEPS`, `FIELD_VISIT_SCHEMA_VERSION`,
  `FIELD_VISIT_TABLES`, `FIELD_VISIT_MODULE` (`{ name: "fieldvisit", layer: "domain", tables,
steps, after: [] }`).
- `createFieldVisitService(data, { onEvent?, texts? })`:
  - `saveDayList(input)`: makes the resource's day list (`version: null`) or replaces it under
    its current version.
  - `getDayList(id)`, `findDayList(resource, day)`: a list or null.
  - `listDayLists({ day?, from?, to?, resource?, limit?, offset? })`: summaries with their job
    counts, by day then the resource's Turkish order, paged.
  - `printPack(dayListId, jobs)`: `buildPrintPack` over the stored list.

### Testing (`@handijitcom/domain-field-visit/testing`)

- `fieldVisitInvariants(db)`: the broken promises of a file (an empty list when sound).

## Events

`onEvent` is told inside the write's transaction (a hook that throws undoes the write):
`fieldvisit.dayList.saved` with the list's id, resource, day and job count.

## Semantics

- A day list's jobs are distinct references, each with an optional `HH:MM` start and end (the
  end not before the start) and a note; at most 300 jobs. Saving the same content again writes
  nothing.
- `printPack` needs the details of every job of the list once and of no other (the list changed
  since the screen read it otherwise). Missing parts are empty; the signature area has the
  program's two lines unless the job names its own. The list row carries the complaint's first
  line and the object's name.

## Errors

`FieldVisitError` is data's `ServiceError` (it crosses the bridge whole). Codes: `INVALID`
(`invalid`), `NOT_FOUND` (`notFound`) and `CONFLICT` (`exists`, with `details.dayListId`); the
name in parentheses is `details.reason`. A stale `version` is data's `VERSION_CONFLICT`.

## Contributing

`npm run verify` runs lint, the architecture check, the type check, the tests at 100 % coverage,
the build, the build check, the size budgets, publint, attw and the smoke test of the packed
tarball.

## Releasing

A push to `master` with a version not yet on npm publishes it with provenance (`publish.yml`).

## Migrating from @handijit/domain-field-visit

- The memory barcode reader's dump import (`recordImport`, `getImport`, `listImports`,
  `parseReaderDump`), the match of readings to a multi-object visit (`matchImport`,
  `visitReadings`, `matchReadings`, `codeKey`) and the visit's bulk "ok" and missing list
  (`planVisitClose`) are gone with their tables (the memory reader and the
  multi-object visit are not in the service engine's scope).
- A field form has one `object` (or null) instead of `objects`; an object has no `label` and no
  `lastResults`, and the list row's `objectCount` is `objectName`.
- Refusal codes carry `details.reason`; a stale `version` is data's `VERSION_CONFLICT`.
- The service takes no `timeZone` or `dateOrder` (they served the reader's dump).
- One schema step; `FIELD_VISIT_SCHEMA_V1_SQL` is `FIELD_VISIT_SCHEMA_SQL`.

## License

[MIT](./LICENSE)
