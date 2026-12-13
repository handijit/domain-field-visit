import { isServiceError } from "@handijitcom/data";
import { compareTr } from "@handijitcom/tr";
import { describe, expect, test } from "vitest";

import type { DayList, SaveDayListInput } from "../../lib";
import { fieldVisitInvariants } from "../../lib/testing";
import { job, openWorld, uid } from "../support/db";

/** A seeded generator, so a failing world can be replayed. */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const NAMES = [
  "Ali Usta",
  "Çetin",
  "Şükrü",
  "İsmail",
  "Cem",
  "Deniz",
  "Ömer",
  "Zeki",
  "Uğur",
];
const DAYS = ["2026-11-13", "2026-11-14", "2026-11-15"];

describe("random worlds", () => {
  test("200 worlds of saves and replaces keep every invariant, one list per resource and day, and the lists in Turkish order", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rnd = random(seed);
      const pick = <T>(list: readonly T[]): T =>
        list[Math.floor(rnd() * list.length)] as T;
      const world = openWorld();
      const model = new Map<string, DayList>();
      for (let step = 0; step < 30; step++) {
        const resource = {
          type: "employee.staff",
          id: uid(Math.floor(rnd() * 5) + 1),
        };
        const day = pick(DAYS);
        const key = `${resource.id}|${day}`;
        const current = model.get(key);
        const input: SaveDayListInput = {
          version: current === undefined ? null : current.version,
          resource,
          resourceName: pick(NAMES),
          day,
          jobs: [
            ...new Set(
              Array.from({ length: Math.floor(rnd() * 5) }, () =>
                Math.floor(rnd() * 8)
              )
            ),
          ].map((n) => ({ job: job(n), start: rnd() < 0.5 ? "09:00" : null })),
        };
        if (rnd() < 0.1 && current !== undefined) {
          const error = (() => {
            try {
              world.field.saveDayList({
                ...input,
                version: current.version - 1 || 99,
              });
            } catch (caught) {
              return caught;
            }
            return null;
          })();
          expect(isServiceError(error)).toBe(true);
          continue;
        }
        model.set(key, world.field.saveDayList(input));
      }
      const rows = world.field.listDayLists({ limit: 500 }).rows;
      expect(rows).toHaveLength(model.size);
      for (let n = 1; n < rows.length; n++) {
        const [a, b] = [rows[n - 1]!, rows[n]!];
        expect(
          a.day < b.day || compareTr(a.resourceName, b.resourceName) <= 0
        ).toBe(true);
      }
      for (const list of model.values())
        expect(world.field.getDayList(list.id)).toEqual(list);
      expect(fieldVisitInvariants(world.db)).toEqual([]);
      world.close();
    }
  }, 60_000);
});
