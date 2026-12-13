import type { DayListId } from "./ids";

/**
 * A polymorphic reference (ORTAK §2): the record type as `<short name>.<entity>`
 * (`scheduling.resource`, `employee.staff`, `workorder.work_order`, `asset.object`) and its UUIDv7
 * id.
 */
type RecordRef = { readonly type: string; readonly id: string };

/** One job of a day list, in the list's order. */
type DayListJob = {
  /** The job, as the engine names it (`workorder.work_order`). */
  job: RecordRef;
  /** Its place in the day, from 1. */
  seq: number;
  /** The planned start and end as times of the day (`HH:MM`), or null. */
  start: string | null;
  end: string | null;
  note: string;
};

/** A resource's ordered jobs for a day (field.dayList). */
type DayList = {
  id: DayListId;
  version: number;
  /** The technician, crew or vehicle (`scheduling.resource`, `employee.staff`). */
  resource: RecordRef;
  /** The resource's name as it was when the list was saved (a display copy, not a key). */
  resourceName: string;
  /** The company's calendar day (`YYYY-MM-DD`). */
  day: string;
  jobs: DayListJob[];
  note: string;
  createdAt: string;
  updatedAt: string;
};

/** A day list in a list: its jobs counted, not given. */
type DayListSummary = Omit<DayList, "jobs"> & { jobCount: number };

/** One page of a list, and the offset of the next one (null on the last). */
type Page<Row> = { rows: Row[]; next: number | null };

export type { DayList, DayListJob, DayListSummary, Page, RecordRef };
