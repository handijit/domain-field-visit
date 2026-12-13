// The service's methods as `@handijitcom/data`'s service bridge lists them: one list gives the
// page's client (`createServiceClient`) and main's dispatcher (`createServiceDispatcher`), and
// `FIELD_VISIT_WRITES` are the ones a read-only installation refuses.

/** Every method a screen may call across the bridge. */
const FIELD_VISIT_METHODS = [
  "saveDayList",
  "getDayList",
  "findDayList",
  "listDayLists",
  "printPack",
] as const;

/** The methods that write. */
const FIELD_VISIT_WRITES = [
  "saveDayList",
] as const satisfies readonly (typeof FIELD_VISIT_METHODS)[number][];

/** A method's name. */
type FieldVisitMethod = (typeof FIELD_VISIT_METHODS)[number];

export { FIELD_VISIT_METHODS, FIELD_VISIT_WRITES };
export type { FieldVisitMethod };
