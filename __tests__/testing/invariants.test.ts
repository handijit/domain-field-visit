import { sortKeyTr } from "@handijitcom/tr";
import { describe, expect, test } from "vitest";

import { fieldVisitInvariants } from "../../lib/testing";
import { job, openDb, tech, uid } from "../support/db";

/** A day list row written past the service, as a broken sync could leave it. */
const insert = (
  db: ReturnType<typeof openDb>,
  n: number,
  jobs: unknown,
  name = "Ali",
  sort = sortKeyTr(name)
) =>
  db
    .prepare(
      `INSERT INTO fieldvisit_day_list (id, version, created_at, updated_at, resource_type,
         resource_id, resource_name, resource_name_sort, day, jobs)
       VALUES (?, 1, '2026-11-13T09:00:00.000Z', '2026-11-13T09:00:00.000Z', ?, ?, ?, ?, ?, ?)`
    )
    .run(
      uid(0xf00 + n),
      tech(n).type,
      tech(n).id,
      name,
      sort,
      "2026-11-13",
      JSON.stringify(jobs)
    );

describe("fieldVisitInvariants", () => {
  test("names every broken promise of a day list", () => {
    const db = openDb();
    const sound = { ...job(1), start: "09:00", end: "10:00", note: "" };
    insert(db, 1, [sound, { ...job(2), start: null, end: null, note: "x" }]);
    expect(fieldVisitInvariants(db)).toEqual([]);
    db.exec("DELETE FROM fieldvisit_day_list");
    const cases: [unknown, string][] = [
      [[{ type: "x", id: "y" }], "job 1 is not a record reference"],
      [[sound, sound], "job 2 is on the list twice"],
      [[{ ...sound, start: "9:00" }], 'job 1 has the start "9:00"'],
      [[{ ...sound, end: 5 }], "job 1 has the end 5"],
      [[{ ...sound, start: "11:00" }], "job 1 ends before it starts"],
      [[{ ...sound, note: null }], "job 1 has no note text"],
    ];
    cases.forEach(([jobs], n) => insert(db, n + 1, jobs));
    insert(db, 9, [{ ...sound, start: null, end: null }], "Çetin", "wrong");
    expect(fieldVisitInvariants(db)).toEqual([
      ...cases.map(
        ([, problem], n) => `day list ${uid(0xf01 + n)}: ${problem}`
      ),
      `day list ${uid(0xf09)}: its sort key is not its name's`,
    ]);
  });
});
