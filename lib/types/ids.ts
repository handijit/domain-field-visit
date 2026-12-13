import type { Id } from "@handijitcom/data";

// The ids of the module's records: UUIDv7 text, branded with the record type
// (`<short name>.<entity>`, ORTAK §2) so one cannot be passed for another. The brand lives only in
// the type checker.

/** A resource's ordered jobs for a day (`fieldvisit_day_list`). */
type DayListId = Id<"fieldvisit.day_list">;

export type { DayListId };
