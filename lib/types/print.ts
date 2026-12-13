import type { RecordRef } from "./model";

// The print data of a day's field forms (field.printPack): the job list and one form per job.
// The engine gathers each job's details from their owners (the account, the object, the work
// order, the forms) and the package puts them in the day list's order with the form's fixed
// parts; the engine's `field-form` template lays them out.

/** The object the job is about (a single-object visit). */
type FieldFormObjectInput = {
  object?: RecordRef | null;
  name: string;
  serial?: string;
  /** Where it is at the address (floor, room, position). */
  location?: string;
};

/** A form field to fill on site, with the value written last time. */
type FieldFormFieldInput = {
  code: string;
  label: string;
  /** The field's kind as the form template names it (`number`, `yes_no`, `choice`, `text`). */
  kind?: string;
  unit?: string;
  /** The value of the last visit, as text. */
  previous?: string;
  options?: readonly string[];
};

/** One job's details for its form. */
type FieldFormJobInput = {
  /** The day list's job it belongs to. */
  job: RecordRef;
  /** The job's number as the user knows it (İE-2026-0042). */
  number: string;
  /** The job's type as the program words it ("Periyodik bakım"). */
  kind?: string;
  customer: {
    name: string;
    phone?: string;
    address?: string;
    contactPerson?: string;
  };
  object?: FieldFormObjectInput | null;
  complaint?: string;
  /** The previous intervention on the same object or address. */
  previous?: { day: string; summary: string; by?: string } | null;
  /** The location note and its photo attachment. */
  location?: { note?: string; photo?: RecordRef | null } | null;
  /** The fault code's possible causes. */
  faultCauses?: readonly { code: string; label: string }[];
  formFields?: readonly FieldFormFieldInput[];
  checklist?: readonly string[];
  /** Who signs; the program's two default lines when not given. */
  signatureLabels?: readonly string[];
};

/** The object's part of a form. */
type FieldFormObject = {
  object: RecordRef | null;
  name: string;
  serial: string;
  location: string;
};

/** One job's field form. */
type FieldForm = {
  seq: number;
  job: RecordRef;
  number: string;
  kind: string;
  start: string | null;
  end: string | null;
  /** The day list's note for the job. */
  note: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    contactPerson: string;
  };
  object: FieldFormObject | null;
  complaint: string;
  previous: { day: string; summary: string; by: string } | null;
  location: { note: string; photo: RecordRef | null };
  faultCauses: { code: string; label: string }[];
  formFields: {
    code: string;
    label: string;
    kind: string;
    unit: string;
    previous: string;
    options: string[];
  }[];
  checklist: string[];
  signatureLabels: string[];
};

/** A row of the day's job list. */
type PrintListRow = {
  seq: number;
  job: RecordRef;
  number: string;
  kind: string;
  start: string | null;
  end: string | null;
  customerName: string;
  phone: string;
  address: string;
  /** The complaint's first line. */
  summary: string;
  /** The object's name, or "" for a job without one. */
  objectName: string;
  note: string;
};

/** The print data of a resource's day: its job list and a form per job, in the list's order. */
type PrintPack = {
  resource: RecordRef;
  resourceName: string;
  day: string;
  /** The day as the form heads it: `13.11.2026 Cuma`. */
  dayLabel: string;
  /** The day list's note. */
  note: string;
  list: PrintListRow[];
  forms: FieldForm[];
};

export type {
  FieldForm,
  FieldFormFieldInput,
  FieldFormJobInput,
  FieldFormObject,
  FieldFormObjectInput,
  PrintListRow,
  PrintPack,
};
