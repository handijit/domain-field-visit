import type { SqlConnection } from "@handijitcom/data/sqlite";
import { sortKeyTr } from "@handijitcom/tr";

import { isRecordRef } from "@handijitcom/domain-field-visit";

type DayListRow = {
  id: string;
  resource_name: string;
  resource_name_sort: string;
  jobs: string;
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/u;

/** What is wrong with a day list's stored jobs, or null. */
const jobsProblem = (text: string): string | null => {
  // The table's CHECK keeps the column a JSON array.
  const jobs = JSON.parse(text) as unknown[];
  const seen = new Set<string>();
  for (const [index, job] of jobs.entries()) {
    const at = `job ${String(index + 1)}`;
    if (!isRecordRef(job)) return `${at} is not a record reference`;
    const { start, end, note } = job as Record<string, unknown>;
    const key = `${job.type}:${job.id}`;
    if (seen.has(key)) return `${at} is on the list twice`;
    seen.add(key);
    for (const [part, value] of [
      ["start", start],
      ["end", end],
    ] as const)
      if (value !== null && !TIME.test(String(value)))
        return `${at} has the ${part} ${JSON.stringify(value)}`;
    if (start !== null && end !== null && String(end) < String(start))
      return `${at} ends before it starts`;
    if (typeof note !== "string") return `${at} has no note text`;
  }
  return null;
};

/**
 * Every broken promise of the module in a file, with SQL of its own: a live day list whose jobs
 * are not distinct references with valid times and a note, or whose sort key is not its
 * resource name's. An empty list is a sound file; a program's tests run it after a scenario or a
 * sync.
 */
const fieldVisitInvariants = (db: SqlConnection): string[] => {
  const broken: string[] = [];
  for (const row of db
    .prepare(
      "SELECT id, resource_name, resource_name_sort, jobs FROM fieldvisit_day_list WHERE deleted_at IS NULL ORDER BY id"
    )
    .all() as DayListRow[]) {
    const problem = jobsProblem(row.jobs);
    if (problem !== null) broken.push(`day list ${row.id}: ${problem}`);
    if (row.resource_name_sort !== sortKeyTr(row.resource_name))
      broken.push(`day list ${row.id}: its sort key is not its name's`);
  }
  return broken;
};

export { fieldVisitInvariants };
