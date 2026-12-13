import type { DataContext } from "@handijitcom/data/sqlite";

import type {
  DayList,
  DayListId,
  DayListQuery,
  DayListSummary,
  FieldFormJobInput,
  Page,
  PrintPack,
  RecordRef,
  SaveDayListInput,
} from "@handijitcom/domain-field-visit";

import { makeInternals } from "./context";
import type { FieldVisitServiceOptions } from "./context";
import {
  findDayList,
  getDayList,
  listDayLists,
  printPack,
  saveDayList,
} from "./day-lists";

/** The module's service face over one company file (`FIELD_VISIT_METHODS`). */
type FieldVisitService = {
  /** Makes a resource's day list (`version: null`) or replaces it under the lock. */
  saveDayList: (input: SaveDayListInput) => DayList;
  /** A day list by id, or null. */
  getDayList: (id: DayListId) => DayList | null;
  /** A resource's day list for a day, or null (field.dayList). */
  findDayList: (resource: RecordRef, day: string) => DayList | null;
  /** Day lists by day or range of days and resource. */
  listDayLists: (query?: DayListQuery) => Page<DayListSummary>;
  /** The print data of a day list's field forms (field.printPack). */
  printPack: (
    dayListId: DayListId,
    jobs: readonly FieldFormJobInput[]
  ) => PrintPack;
};

/**
 * The module's service over the host's data context: every write in one transaction of the file
 * (the host's, or data's savepoints), journaled through `@handijitcom/data`'s store (so data's
 * undo stack takes it back). Needs `migrateDataTables` and `migrateFieldVisitSchema` done.
 */
const createFieldVisitService = (
  data: DataContext,
  options: FieldVisitServiceOptions = {}
): FieldVisitService => {
  const internals = makeInternals(data, options);
  return {
    saveDayList: (input) => saveDayList(internals, input),
    getDayList: (id) => getDayList(internals, id),
    findDayList: (resource, day) => findDayList(internals, resource, day),
    listDayLists: (query) => listDayLists(internals, query),
    printPack: (dayListId, jobs) => printPack(internals, dayListId, jobs),
  };
};

export { createFieldVisitService };
export type { FieldVisitService };
