// The module's limits: lengths and ranges every write and every print input is held to.

const LIMITS = {
  /** A record type: `<short name>.<entity>` (ORTAK §2). */
  refType: 64,
  resourceName: 200,
  note: 1000,
  /** Jobs on one day list. */
  jobs: 300,
  /** Parts of a field form: fault causes, form fields, field options, checklist lines, signatures. */
  formItems: 500,
  /** A text on a field form (a complaint, a summary, a note, an address). */
  formText: 4000,
  /** A short text on a field form (a name, a label, a phone). */
  formLabel: 300,
  /** Rows of one page of a list. */
  page: { default: 100, max: 500 },
} as const;

export { LIMITS };
