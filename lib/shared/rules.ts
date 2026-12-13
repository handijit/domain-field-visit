import { isId } from "@handijitcom/data";

import type { RecordRef } from "../types/model";
import { LIMITS } from "./constants";

/** A record type as ORTAK §2 writes it: `<short name>.<entity>`. */
const isRecordType = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= LIMITS.refType &&
  /^[a-z][a-z0-9]*\.[a-z][a-z0-9_]*$/.test(value);

/** A polymorphic reference: a record type and a UUIDv7 id (ORTAK §2). */
const isRecordRef = (value: unknown): value is RecordRef => {
  if (typeof value !== "object" || value === null) return false;
  const { type, id } = value as Record<string, unknown>;
  return isRecordType(type) && isId(id);
};

/** Whether two references name the same record. */
const sameRef = (a: RecordRef | null, b: RecordRef | null): boolean =>
  a !== null && b !== null && a.type === b.type && a.id === b.id;

export { isRecordRef, isRecordType, sameRef };
