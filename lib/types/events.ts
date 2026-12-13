import type { DayListId } from "./ids";
import type { RecordRef } from "./model";

/**
 * What the module tells the program inside each write's transaction (`@handijitcom/engine-kit`'s
 * event hooks): a screen refreshes. A hook that throws undoes the whole write.
 */
type FieldVisitEvent = {
  /** A day list was made or replaced. */
  readonly type: "fieldvisit.dayList.saved";
  readonly dayListId: DayListId;
  readonly resource: RecordRef;
  readonly day: string;
  readonly jobCount: number;
};

/** The type names of `FieldVisitEvent`. */
type FieldVisitEventType = FieldVisitEvent["type"];

export type { FieldVisitEvent, FieldVisitEventType };
