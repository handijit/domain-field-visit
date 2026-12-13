import { isTimeOfDay } from "@handijitcom/date";
import { sortKeyTr } from "@handijitcom/tr";

import {
  buildPrintPack,
  fillText,
  LIMITS,
  sameRef,
} from "@handijitcom/domain-field-visit";
import type {
  DayList,
  DayListJob,
  DayListQuery,
  DayListSummary,
  FieldFormJobInput,
  Page,
  PrintPack,
  RecordRef,
  SaveDayListInput,
} from "@handijitcom/domain-field-visit";

import type { Internals } from "./context";

/** A day list's row. */
type DayListRow = {
  id: string;
  version: number;
  created_at: string;
  updated_at: string;
  resource_type: string;
  resource_id: string;
  resource_name: string;
  day: string;
  jobs: string;
  note: string;
};

/** A job as the `jobs` column keeps it. */
type StoredJob = {
  type: string;
  id: string;
  start: string | null;
  end: string | null;
  note: string;
};

const COLUMNS = `id, version, created_at, updated_at, resource_type, resource_id, resource_name,
  day, jobs, note`;

const BY_RESOURCE_DAY = `SELECT ${COLUMNS} FROM fieldvisit_day_list
  WHERE resource_type = ? AND resource_id = ? AND day = ? AND deleted_at IS NULL`;

const headOf = (row: DayListRow): Omit<DayList, "jobs"> => ({
  id: row.id as DayList["id"],
  version: row.version,
  resource: { type: row.resource_type, id: row.resource_id },
  resourceName: row.resource_name,
  day: row.day,
  note: row.note,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toDayList = (row: DayListRow): DayList => ({
  ...headOf(row),
  jobs: (JSON.parse(row.jobs) as StoredJob[]).map((job, index): DayListJob => ({
    job: { type: job.type, id: job.id },
    seq: index + 1,
    start: job.start,
    end: job.end,
    note: job.note,
  })),
});

const findRow = (internals: Internals, id: unknown): DayListRow | undefined =>
  typeof id === "string"
    ? internals.get<DayListRow>(
        `SELECT ${COLUMNS} FROM fieldvisit_day_list WHERE id = ? AND deleted_at IS NULL`,
        id
      )
    : undefined;

/** A day list by its id, or null. */
const getDayList = (internals: Internals, id: string): DayList | null => {
  const row = findRow(internals, id);
  return row === undefined ? null : toDayList(row);
};

/** A resource's day list for a day, or null (field.dayList). */
const findDayList = (
  internals: Internals,
  resource: RecordRef,
  day: string
): DayList | null => {
  const ref = internals.ref(
    resource,
    "resource",
    internals.texts.dayLists.resourceInvalid
  );
  const row = internals.get<DayListRow>(
    BY_RESOURCE_DAY,
    ref.type,
    ref.id,
    internals.day(day, "day")
  );
  return row === undefined ? null : toDayList(row);
};

/** The jobs of a save, checked, in the day's order. */
const jobsOf = (internals: Internals, jobs: unknown): StoredJob[] => {
  const t = internals.texts.dayLists;
  if (!Array.isArray(jobs)) internals.fail("invalid", t.jobsInvalid, "jobs");
  const list = jobs as readonly unknown[];
  if (list.length > LIMITS.jobs)
    internals.fail(
      "invalid",
      fillText(t.jobsTooMany, { max: LIMITS.jobs }),
      "jobs"
    );
  const seen: RecordRef[] = [];
  return list.map((value, index) => {
    const seq = index + 1;
    const field = `jobs.${String(index)}`;
    const entry = (
      typeof value === "object" && value !== null ? value : {}
    ) as Record<string, unknown>;
    const job = internals.ref(
      entry.job,
      `${field}.job`,
      fillText(t.jobInvalid, { seq })
    );
    if (seen.some((other) => sameRef(other, job)))
      internals.fail("invalid", fillText(t.jobTwice, { seq }), `${field}.job`);
    seen.push(job);
    const time = (part: "start" | "end"): string | null => {
      const raw = entry[part];
      if (raw === undefined || raw === null) return null;
      return isTimeOfDay(raw)
        ? (raw as string)
        : internals.fail(
            "invalid",
            fillText(t.timeInvalid, { seq }),
            `${field}.${part}`
          );
    };
    const start = time("start");
    const end = time("end");
    if (start !== null && end !== null && end < start)
      internals.fail(
        "invalid",
        fillText(t.endBeforeStart, { seq }),
        `${field}.end`
      );
    return {
      type: job.type,
      id: job.id,
      start,
      end,
      note: internals.text(
        entry.note,
        LIMITS.note,
        `${field}.note`,
        fillText(t.jobNoteLong, { seq, max: "{max}" })
      ),
    };
  });
};

/**
 * Makes a resource's day list, or replaces it under the lock: `version: null` makes it (refused
 * with `CONFLICT`, `details.reason` `exists` and `details.dayListId` when the resource's day has
 * its list), the list's current version replaces its jobs, name and note (data's
 * `VERSION_CONFLICT` with `details.currentVersion` when someone saved it in between; `NOT_FOUND`
 * when the resource's day has no list).
 */
const saveDayList = (
  internals: Internals,
  input: SaveDayListInput
): DayList => {
  const t = internals.texts.dayLists;
  const resource = internals.ref(input.resource, "resource", t.resourceInvalid);
  const day = internals.day(input.day, "day", t.dayInvalid);
  const jobs = jobsOf(internals, input.jobs);
  const resourceName = internals.text(
    input.resourceName,
    LIMITS.resourceName,
    "resourceName",
    t.resourceNameLong
  );
  const values = {
    resource_name: resourceName,
    resource_name_sort: sortKeyTr(resourceName),
    jobs: JSON.stringify(jobs),
    note: internals.text(input.note, LIMITS.note, "note", t.noteLong),
  };
  const version = input.version;
  if (
    version !== null &&
    (!Number.isSafeInteger(version) || (version as number) < 1)
  )
    internals.fail("invalid", t.versionInvalid, "version");
  return internals.data.transaction(() => {
    const existing = internals.get<DayListRow>(
      BY_RESOURCE_DAY,
      resource.type,
      resource.id,
      day
    );
    let id: string;
    if (version === null) {
      if (existing !== undefined)
        internals.fail("exists", t.exists, "day", {
          dayListId: existing.id,
          currentVersion: existing.version,
        });
      id = internals.stores.dayList.insert({
        resource_type: resource.type,
        resource_id: resource.id,
        day,
        ...values,
      }).id as string;
    } else {
      if (existing === undefined)
        return internals.fail("notFound", t.notFound, "version");
      internals.stores.dayList.update(existing.id, version, values);
      id = existing.id;
    }
    const saved = toDayList(findRow(internals, id) as DayListRow);
    internals.emit({
      type: "fieldvisit.dayList.saved",
      dayListId: saved.id,
      resource,
      day,
      jobCount: saved.jobs.length,
    });
    return saved;
  });
};

/** Day lists by day (or a range of days) and resource, by day then the resource's Turkish order. */
const listDayLists = (
  internals: Internals,
  query: DayListQuery = {}
): Page<DayListSummary> => {
  const { limit, offset } = internals.page(query);
  const where = ["deleted_at IS NULL"];
  const params: string[] = [];
  if (query.day !== undefined) {
    where.push("day = ?");
    params.push(internals.day(query.day, "day"));
  }
  const from =
    query.from === undefined ? null : internals.day(query.from, "from");
  const to = query.to === undefined ? null : internals.day(query.to, "to");
  if (from !== null && to !== null && from > to)
    internals.fail("invalid", internals.texts.queries.rangeInverted, "from");
  if (from !== null) {
    where.push("day >= ?");
    params.push(from);
  }
  if (to !== null) {
    where.push("day <= ?");
    params.push(to);
  }
  if (query.resource !== undefined) {
    const resource = internals.ref(
      query.resource,
      "resource",
      internals.texts.queries.refInvalid
    );
    where.push("resource_type = ? AND resource_id = ?");
    params.push(resource.type, resource.id);
  }
  const rows = internals.all<DayListRow & { job_count: number }>(
    `SELECT ${COLUMNS}, json_array_length(jobs) AS job_count FROM fieldvisit_day_list
     WHERE ${where.join(" AND ")} ORDER BY day, resource_name_sort, id LIMIT ? OFFSET ?`,
    ...params,
    limit + 1,
    offset
  );
  return {
    rows: rows
      .slice(0, limit)
      .map((row) => ({ ...headOf(row), jobCount: row.job_count })),
    next: rows.length > limit ? offset + limit : null,
  };
};

/** The print data of a day list's field forms (field.printPack). */
const printPack = (
  internals: Internals,
  dayListId: string,
  jobs: readonly FieldFormJobInput[]
): PrintPack => {
  const row =
    findRow(internals, dayListId) ??
    internals.fail("notFound", internals.texts.dayLists.notFound, "dayListId");
  return buildPrintPack(toDayList(row), jobs, internals.texts);
};

export { findDayList, getDayList, listDayLists, printPack, saveDayList };
