import { createUndoStack } from "@handijitcom/data/sqlite";
import { afterEach, describe, expect, test } from "vitest";

import { FIELD_VISIT_TABLES } from "../../lib/sqlite";
import type { DayList, DayListId, SaveDayListInput } from "../../lib";
import { isFieldVisitError } from "../../lib";
import { isServiceError } from "@handijitcom/data";
import { fieldVisitInvariants } from "../../lib/testing";
import { job, openWorld, tech, uid } from "../support/db";
import type { TestWorld } from "../support/db";
import { why as refusal2 } from "../support/refusal";

let world: TestWorld;
afterEach(() => world.close());

const base = (patch: Partial<SaveDayListInput> = {}): SaveDayListInput => ({
  version: null,
  resource: tech(1),
  resourceName: "Ali Usta",
  day: "2026-11-13",
  jobs: [
    { job: job(1), start: "09:00", end: "10:30", note: " Önce ara " },
    { job: job(2) },
  ],
  ...patch,
});

/** The refusal of a save, as code, message, field and details. */
const refusal = (input: SaveDayListInput) => {
  try {
    world.field.saveDayList(input);
  } catch (error) {
    if (!isFieldVisitError(error) && !isServiceError(error)) throw error;
    return {
      code: error.code,
      message: error.message,
      field: error.fields[0]?.field,
      details: error.details,
    };
  }
  throw new Error("not refused");
};

describe("day lists", () => {
  test("takes the program's words", () => {
    world = openWorld({ texts: { dayLists: { dayInvalid: "Tarih yanlış." } } });
    expect(refusal(base({ day: "x" })).message).toBe("Tarih yanlış.");
  });

  test("makes a resource's day list in the given order and finds it by resource and day (field.dayList)", () => {
    world = openWorld();
    const saved = world.field.saveDayList(base({ note: "Araç 34 ABC 12" }));
    expect(saved).toMatchObject({
      version: 1,
      resource: tech(1),
      resourceName: "Ali Usta",
      day: "2026-11-13",
      note: "Araç 34 ABC 12",
      jobs: [
        { job: job(1), seq: 1, start: "09:00", end: "10:30", note: "Önce ara" },
        { job: job(2), seq: 2, start: null, end: null, note: "" },
      ],
    });
    expect(world.field.findDayList(tech(1), "2026-11-13")).toEqual(saved);
    expect(world.field.getDayList(saved.id)).toEqual(saved);
    expect(world.field.findDayList(tech(1), "2026-11-14")).toBeNull();
    expect(world.field.findDayList(tech(2), "2026-11-13")).toBeNull();
    expect(world.field.getDayList(uid(0xfff) as DayListId)).toBeNull();
    expect(world.events).toEqual([
      {
        type: "fieldvisit.dayList.saved",
        dayListId: saved.id,
        resource: tech(1),
        day: "2026-11-13",
        jobCount: 2,
      },
    ]);
    expect(fieldVisitInvariants(world.db)).toEqual([]);
  });

  test("replaces the list under the lock: reorder, a job added, one dropped", () => {
    world = openWorld();
    const first = world.field.saveDayList(base());
    const second = world.field.saveDayList(
      base({
        version: first.version,
        resourceName: "Ali Usta (Ekip 2)",
        jobs: [{ job: job(3), start: "08:00" }, { job: job(1) }],
      })
    );
    expect(second.id).toBe(first.id);
    expect(second.version).toBe(2);
    expect(second.jobs.map((entry) => [entry.seq, entry.job.id])).toEqual([
      [1, job(3).id],
      [2, job(1).id],
    ]);
    // A save that changes nothing writes nothing.
    const same = world.field.saveDayList(
      base({
        version: 2,
        resourceName: "Ali Usta (Ekip 2)",
        jobs: [{ job: job(3), start: "08:00" }, { job: job(1) }],
      })
    );
    expect(same.version).toBe(2);
    expect(refusal(base({ version: 1 }))).toMatchObject({
      code: "VERSION_CONFLICT",
      details: { currentVersion: 2 },
    });
    expect(refusal(base())).toMatchObject({
      code: "CONFLICT",
      field: "day",
      details: { reason: "exists", dayListId: first.id, currentVersion: 2 },
    });
    expect(refusal(base({ version: 1, day: "2026-11-14" }))).toMatchObject({
      code: "NOT_FOUND",
      field: "version",
      details: { reason: "notFound" },
    });
  });

  test("an emptied list stays the day's list, and data's undo takes a save back", () => {
    world = openWorld();
    const undo = createUndoStack(world.data, {
      tables: Object.values(FIELD_VISIT_TABLES),
    });
    const first = undo.track("Gün listesi", () =>
      world.field.saveDayList(base())
    );
    undo.track("Gün listesi", () =>
      world.field.saveDayList(base({ version: first.version, jobs: [] }))
    );
    expect(world.field.findDayList(tech(1), "2026-11-13")?.jobs).toEqual([]);
    undo.undo();
    expect(
      (world.field.findDayList(tech(1), "2026-11-13") as DayList).jobs
    ).toHaveLength(2);
    undo.undo();
    expect(world.field.findDayList(tech(1), "2026-11-13")).toBeNull();
  });

  test("refuses what it cannot keep, naming the field", () => {
    world = openWorld();
    const cases: [SaveDayListInput, string, string][] = [
      [
        base({ resource: { type: "x", id: uid(1) } }),
        "Kaynak geçersiz: türü ve kimliği birlikte verilmeli (ör. scheduling.resource).",
        "resource",
      ],
      [
        base({ day: "13.11.2026" }),
        "Gün geçersiz; GG.AA.YYYY biçiminde bir tarih seçin.",
        "day",
      ],
      [base({ jobs: "x" as never }), "İş listesi bir dizi olmalı.", "jobs"],
      [
        base({
          jobs: Array.from({ length: 301 }, (_, n) => ({ job: job(n) })),
        }),
        "Bir gün listesinde en çok 300 iş olabilir.",
        "jobs",
      ],
      [
        base({ jobs: [{ job: job(1) }, null as never] }),
        "2. iş geçersiz: türü ve kimliği birlikte verilmeli (ör. workorder.work_order).",
        "jobs.1.job",
      ],
      [
        base({ jobs: [{ job: job(1) }, { job: { ...job(1) } }] }),
        "2. iş listede iki kez var.",
        "jobs.1.job",
      ],
      [
        base({ jobs: [{ job: job(1), start: "24:00" }] }),
        "1. işin saati geçersiz; SS:DD biçiminde yazın.",
        "jobs.0.start",
      ],
      [
        base({ jobs: [{ job: job(1), end: "9:00" }] }),
        "1. işin saati geçersiz; SS:DD biçiminde yazın.",
        "jobs.0.end",
      ],
      [
        base({ jobs: [{ job: job(1), start: "10:00", end: "09:59" }] }),
        "1. işin bitiş saati başlangıçtan önce olamaz.",
        "jobs.0.end",
      ],
      [
        base({ jobs: [{ job: job(1), note: "x".repeat(1001) }] }),
        "1. işin notu en çok 1000 karakter olabilir.",
        "jobs.0.note",
      ],
      [
        base({ resourceName: "x".repeat(201) }),
        "Kaynak adı en çok 200 karakter olabilir.",
        "resourceName",
      ],
      [
        base({ note: "x".repeat(1001) }),
        "Not en çok 1000 karakter olabilir.",
        "note",
      ],
      [
        base({ version: 0 }),
        "Sürüm geçersiz; kaydı yenileyip yeniden deneyin.",
        "version",
      ],
      [
        base({ version: 1.5 }),
        "Sürüm geçersiz; kaydı yenileyip yeniden deneyin.",
        "version",
      ],
    ];
    for (const [input, message, field] of cases)
      expect(refusal(input), message).toMatchObject({
        code: "INVALID",
        message,
        field,
      });
    // The boundaries themselves are kept: 300 jobs, a job from 00:00 to 23:59, equal times.
    const saved = world.field.saveDayList(
      base({
        jobs: Array.from({ length: 300 }, (_, n) =>
          n === 0
            ? { job: job(n), start: "00:00", end: "23:59" }
            : { job: job(n), start: "12:00", end: "12:00" }
        ),
      })
    );
    expect(saved.jobs).toHaveLength(300);
    expect(world.events).toHaveLength(1);
  });

  test("lists the days in order with their job counts, by day, range and resource", () => {
    world = openWorld();
    world.field.saveDayList(base({ resourceName: "Veli" }));
    world.field.saveDayList(
      base({ resource: tech(3), resourceName: "Çetin", jobs: [] })
    );
    world.field.saveDayList(
      base({ resource: tech(2), resourceName: "Ali", jobs: [{ job: job(5) }] })
    );
    world.field.saveDayList(base({ day: "2026-11-14", jobs: [] }));
    const names = (query = {}) =>
      world.field
        .listDayLists(query)
        .rows.map(
          (row) => `${row.day} ${row.resourceName} ${String(row.jobCount)}`
        );
    // The resources in Turkish order: Ç between C and D, not after Z.
    expect(names()).toEqual([
      "2026-11-13 Ali 1",
      "2026-11-13 Çetin 0",
      "2026-11-13 Veli 2",
      "2026-11-14 Ali Usta 0",
    ]);
    expect(names({ day: "2026-11-14" })).toEqual(["2026-11-14 Ali Usta 0"]);
    expect(names({ from: "2026-11-14" })).toEqual(["2026-11-14 Ali Usta 0"]);
    expect(names({ to: "2026-11-13" })).toHaveLength(3);
    expect(
      names({ from: "2026-11-13", to: "2026-11-13", resource: tech(2) })
    ).toEqual(["2026-11-13 Ali 1"]);
    const page = world.field.listDayLists({ limit: 2 });
    expect(page.next).toBe(2);
    expect(world.field.listDayLists({ limit: 2, offset: 2 })).toMatchObject({
      next: null,
    });
    expect(page.rows[0]).not.toHaveProperty("jobs");
    for (const [query, message] of [
      [{ day: "x" }, "Gün geçersiz; GG.AA.YYYY biçiminde bir tarih seçin."],
      [
        { from: "2026-11-14", to: "2026-11-13" },
        "Başlangıç günü bitiş gününden sonra olamaz.",
      ],
      [
        { resource: { type: "a.b", id: "x" } },
        "Kayıt geçersiz: türü ve kimliği birlikte verilmeli.",
      ],
      [
        { limit: 0 },
        "Sayfa boyu 1 ile 500 arasında, başlangıç sıfır ya da daha büyük olmalı.",
      ],
      [
        { limit: 501 },
        "Sayfa boyu 1 ile 500 arasında, başlangıç sıfır ya da daha büyük olmalı.",
      ],
      [
        { offset: -1 },
        "Sayfa boyu 1 ile 500 arasında, başlangıç sıfır ya da daha büyük olmalı.",
      ],
      [
        { limit: 1.5 },
        "Sayfa boyu 1 ile 500 arasında, başlangıç sıfır ya da daha büyük olmalı.",
      ],
      [
        { offset: 0.5 },
        "Sayfa boyu 1 ile 500 arasında, başlangıç sıfır ya da daha büyük olmalı.",
      ],
    ] as const)
      expect(() => world.field.listDayLists(query as never), message).toThrow(
        message
      );
    expect(() => world.field.findDayList(tech(1), "2026-13-01")).toThrow(
      "Gün geçersiz"
    );
    expect(() =>
      world.field.findDayList({ type: "x", id: "y" }, "2026-11-13")
    ).toThrow("Kaynak geçersiz");
  });

  test("prints a day list's field forms, and refuses a missing list", () => {
    world = openWorld();
    const saved = world.field.saveDayList(base());
    const pack = world.field.printPack(saved.id, [
      { job: job(2), number: "İE-2", customer: { name: "Can Öz" } },
      { job: job(1), number: "İE-1", customer: { name: "Gül Apt." } },
    ]);
    expect(pack.list.map((row) => [row.seq, row.number, row.start])).toEqual([
      [1, "İE-1", "09:00"],
      [2, "İE-2", null],
    ]);
    expect(pack.dayLabel).toBe("13.11.2026 Cuma");
    expect(() => world.field.printPack(uid(0xfff) as DayListId, [])).toThrow(
      "Gün listesi bulunamadı"
    );
    expect(refusal2(() => world.field.printPack(7 as never, []))).toMatchObject(
      {
        code: "NOT_FOUND",
        field: "dayListId",
        reason: "notFound",
      }
    );
  });
});
