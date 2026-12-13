import type { RecordRef } from "./model";

/** A job of a day list to save, in the day's order. */
type DayListJobInput = {
  job: RecordRef;
  /** The planned start and end (`HH:MM`); the end not before the start. */
  start?: string | null;
  end?: string | null;
  note?: string;
};

/** A resource's day list: made the first time, replaced under the lock after. */
type SaveDayListInput = {
  /** Null for a new list; the list's current version to replace it. */
  version: number | null;
  resource: RecordRef;
  resourceName?: string;
  /** The company's calendar day (`YYYY-MM-DD`). */
  day: string;
  /** The jobs in the day's order; a job once. */
  jobs: readonly DayListJobInput[];
  note?: string;
};

/** A filter over day lists, by day then the resource's name in Turkish order. */
type DayListQuery = {
  /** One day, or a range of days (inclusive). */
  day?: string;
  from?: string;
  to?: string;
  resource?: RecordRef;
  limit?: number;
  offset?: number;
};

export type { DayListJobInput, DayListQuery, SaveDayListInput };
