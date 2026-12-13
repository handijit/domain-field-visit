import { isFieldVisitError } from "../../lib";
import type { FieldVisitError } from "../../lib";

/** The refusal a piece of work throws; fails the test when it throws something else or nothing. */
const refusal = (work: () => unknown): FieldVisitError => {
  try {
    work();
  } catch (error) {
    if (isFieldVisitError(error)) return error;
    throw error;
  }
  throw new Error("expected a refusal");
};

/** The refusal's code, message, first field and reason. */
const why = (work: () => unknown) => {
  const error = refusal(work);
  return {
    code: error.code,
    message: error.message,
    field: error.fields[0]?.field,
    reason: error.details.reason,
  };
};

export { refusal, why };
