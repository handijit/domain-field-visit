import { isServiceError, ServiceError } from "@handijitcom/data";
import type {
  FieldIssue,
  JsonValue,
  ServiceErrorOptions,
  ServiceFailure,
} from "@handijitcom/data";

/**
 * Why an operation was refused, in the refusal codes every package shares (ORTAK §10):
 *
 * - `INVALID`: an input to correct (`fields` names each field and what to do), also print data
 *   that does not fit the day list (the list changed since the screen read it).
 * - `NOT_FOUND`: the day list does not exist (any more).
 * - `CONFLICT`: the resource's day has its list already (`details.dayListId`).
 *
 * `details.reason` names the refusal (`FieldVisitRefusal`). A stale `version` is data's
 * `VERSION_CONFLICT` (with `details.currentVersion`).
 */
type FieldVisitErrorCode = "INVALID" | "NOT_FOUND" | "CONFLICT";

/** The code of each refusal (`details.reason`). */
const FIELD_VISIT_REFUSAL_CODES = Object.freeze({
  invalid: "INVALID",
  notFound: "NOT_FOUND",
  exists: "CONFLICT",
} as const satisfies Record<string, FieldVisitErrorCode>);

/** The refusal behind an error, in its `details.reason`. */
type FieldVisitRefusal = keyof typeof FIELD_VISIT_REFUSAL_CODES;

/**
 * A refusal with a sentence for the user (`message`, Turkish by default, from the program's
 * texts), a `code` (ORTAK §10), the fields to correct (`fields`) and what the screen needs
 * (`details`, with `reason`): `@handijitcom/data`'s `ServiceError`, so the data process's bridge
 * carries it whole. A programmer's mistake (a wrong type of option) is a `TypeError` instead.
 */
class FieldVisitError extends ServiceError<FieldVisitErrorCode> {
  constructor(
    message: string,
    code: FieldVisitErrorCode,
    options: ServiceErrorOptions = {}
  ) {
    super(message, code, options);
    this.name = "FieldVisitError";
  }
}

/** True for a `FieldVisitError`, also one from another copy of this package or process. */
const isFieldVisitError = (value: unknown): value is FieldVisitError =>
  isServiceError(value, "FieldVisitError");

/** A `FieldVisitError` rebuilt from a failure that crossed a process (data's client). */
const reviveFieldVisitError = (failure: ServiceFailure): FieldVisitError =>
  new FieldVisitError(failure.message, failure.code as FieldVisitErrorCode, {
    fields: failure.fields,
    details: failure.details,
  });

/**
 * The error of a refusal: its sentence, its code, the field to correct (or the issues of several
 * fields) and `details.reason` beside the given details.
 */
const fieldVisitError = (
  reason: FieldVisitRefusal,
  message: string,
  {
    field,
    fields,
    details = {},
  }: {
    field?: string;
    fields?: readonly FieldIssue[];
    details?: Readonly<Record<string, JsonValue>>;
  } = {}
): FieldVisitError =>
  new FieldVisitError(message, FIELD_VISIT_REFUSAL_CODES[reason], {
    fields: fields ?? (field === undefined ? [] : [{ field, message }]),
    details: { reason, ...details },
  });

export {
  FIELD_VISIT_REFUSAL_CODES,
  FieldVisitError,
  fieldVisitError,
  isFieldVisitError,
  reviveFieldVisitError,
};
export type { FieldVisitErrorCode, FieldVisitRefusal };
