import { DatabaseSync } from "node:sqlite";

import { createDataContext, migrateDataTables } from "@handijitcom/data/sqlite";
import { expect, test } from "vitest";

import {
  createFieldVisitService,
  migrateFieldVisitSchema,
} from "../lib/sqlite";

// The README's quick start, as written there.
test("quick start", () => {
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
  expect(field.findDayList(tech, "2026-11-13")?.jobs[0]?.start).toBe("09:00");
  expect(pack.dayLabel).toBe("13.11.2026 Cuma");
  expect(pack.list[0]?.objectName).toBe("Kombi");
});
