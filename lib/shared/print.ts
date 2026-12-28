import { isCalendarDate } from "@handijitcom/data";
import { DAY_NAMES, getIsoWeekday } from "@handijitcom/date";
import { formatPhone } from "@handijitcom/tr";

import type { DayList, RecordRef } from "../types/model";
import type {
  FieldForm,
  FieldFormJobInput,
  FieldFormObject,
  PrintPack,
} from "../types/print";
import { LIMITS } from "./constants";
import { fieldVisitError } from "./errors";
import { isRecordRef, sameRef } from "./rules";
import { fillText, mergeFieldVisitTexts } from "./texts";
import type { FieldVisitTexts } from "./texts";

type Field = keyof FieldVisitTexts["printFields"];

/** A refusal of the print data on one field. */
const refuse = (message: string, field: string): never => {
  throw fieldVisitError("invalid", message, { field });
};

/** The checks of one job's details, each refusal naming the job and the field. */
const checker = (texts: FieldVisitTexts, number: string, path: string) => {
  const fail = (key: keyof FieldVisitTexts["print"], field: Field, max = 0) =>
    refuse(
      fillText(texts.print[key], {
        number,
        field: texts.printFields[field],
        max,
      }),
      `${path}.${field}`
    );
  /** A text no longer than `max`, trimmed; `""` for a missing one unless it is required. */
  const text = (
    value: unknown,
    field: Field,
    { max = LIMITS.formLabel as number, required = false } = {}
  ): string => {
    if (value === undefined || value === null) {
      if (required) fail("required", field);
      return "";
    }
    if (typeof value !== "string") return fail("invalid", field);
    const trimmed = value.trim();
    if (required && trimmed === "") fail("required", field);
    if (trimmed.length > max) fail("textLong", field, max);
    return trimmed;
  };
  /** A list no longer than `LIMITS.formItems`; `[]` for a missing one. */
  const list = <T>(value: unknown, field: Field): readonly T[] => {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) return fail("invalid", field);
    if (value.length > LIMITS.formItems)
      fail("listLong", field, LIMITS.formItems);
    return value as readonly T[];
  };
  /** An object of named parts. */
  const record = (value: unknown, field: Field): Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : fail("invalid", field);
  const day = (value: unknown, field: Field): string =>
    isCalendarDate(value) ? value : fail("dayInvalid", field);
  const ref = (value: unknown, field: Field): RecordRef | null => {
    if (value === undefined || value === null) return null;
    return isRecordRef(value)
      ? { type: value.type, id: value.id }
      : fail("refInvalid", field);
  };
  return { text, list, record, day, ref };
};

/** One job's details checked and laid out as its form. */
const formOf = (
  texts: FieldVisitTexts,
  input: FieldFormJobInput,
  index: number,
  slot: { seq: number; start: string | null; end: string | null; note: string }
): FieldForm => {
  const c = checker(texts, input.number, `jobs.${String(index)}`);
  const customer = c.record(input.customer, "customer");
  const object =
    input.object === undefined || input.object === null
      ? null
      : ((): FieldFormObject => {
          const value = c.record(input.object, "object");
          return {
            object: c.ref(value.object, "object"),
            name: c.text(value.name, "objectName", { required: true }),
            serial: c.text(value.serial, "serial"),
            location: c.text(value.location, "objectLocation"),
          };
        })();
  const previous =
    input.previous === undefined || input.previous === null
      ? null
      : (() => {
          const value = c.record(input.previous, "previous");
          return {
            day: c.day(value.day, "previousDay"),
            summary: c.text(value.summary, "previousSummary", {
              max: LIMITS.formText,
              required: true,
            }),
            by: c.text(value.by, "previousBy"),
          };
        })();
  const location =
    input.location === undefined || input.location === null
      ? {}
      : c.record(input.location, "location");
  const phone = c.text(customer.phone, "phone");
  const signatureLabels = c
    .list<unknown>(input.signatureLabels, "signatureLabels")
    .map((value) => c.text(value, "signatureLabels", { required: true }));
  return {
    seq: slot.seq,
    job: { type: input.job.type, id: input.job.id },
    number: input.number,
    kind: c.text(input.kind, "kind"),
    start: slot.start,
    end: slot.end,
    note: slot.note,
    customer: {
      name: c.text(customer.name, "customerName", { required: true }),
      // As it is read out, not as it is stored ("+90532…"); a foreign number stays as it was typed.
      phone: formatPhone(phone) ?? phone,
      address: c.text(customer.address, "address", { max: LIMITS.formText }),
      contactPerson: c.text(customer.contactPerson, "contactPerson"),
    },
    object,
    complaint: c.text(input.complaint, "complaint", { max: LIMITS.formText }),
    previous,
    location: {
      note: c.text(location.note, "locationNote", { max: LIMITS.formText }),
      photo: c.ref(location.photo, "locationPhoto"),
    },
    faultCauses: c
      .list<unknown>(input.faultCauses, "faultCauses")
      .map((value) => {
        const cause = c.record(value, "faultCauses");
        return {
          code: c.text(cause.code, "faultCode", { required: true }),
          label: c.text(cause.label, "faultLabel", { required: true }),
        };
      }),
    formFields: c.list<unknown>(input.formFields, "formFields").map((value) => {
      const field = c.record(value, "formFields");
      return {
        code: c.text(field.code, "fieldCode", { required: true }),
        label: c.text(field.label, "fieldLabel", { required: true }),
        kind: c.text(field.kind, "fieldKind"),
        unit: c.text(field.unit, "fieldUnit"),
        previous: c.text(field.previous, "fieldPrevious", {
          max: LIMITS.formText,
        }),
        options: c
          .list<unknown>(field.options, "fieldOptions")
          .map((option) => c.text(option, "fieldOptions", { required: true })),
      };
    }),
    checklist: c
      .list<unknown>(input.checklist, "checklist")
      .map((line) =>
        c.text(line, "checklist", { max: LIMITS.formText, required: true })
      ),
    signatureLabels:
      signatureLabels.length > 0
        ? signatureLabels
        : [texts.print.signatureCustomer, texts.print.signatureTechnician],
  };
};

/** A calendar day as the form heads it: `13.11.2026 Cuma`. */
const dayLabelOf = (day: string): string => {
  const [year, month, date] = day.split("-") as [string, string, string];
  return `${date}.${month}.${year} ${DAY_NAMES[getIsoWeekday(day) - 1] as string}`;
};

/**
 * The print data of a day list's field forms (field.printPack): the job list and one form per
 * job in the list's order, from the details the engine gathered for each job. Every job of the
 * list needs its details once, and no details may name a job the list does not hold (the list
 * changed since the screen read it): `INVALID` otherwise. Missing parts are empty, and the
 * signature area has the program's two lines unless the job names its own.
 */
const buildPrintPack = (
  dayList: DayList,
  jobs: readonly FieldFormJobInput[],
  texts: FieldVisitTexts = mergeFieldVisitTexts()
): PrintPack => {
  const p = texts.print;
  if (!Array.isArray(jobs)) refuse(p.jobsInvalid, "jobs");
  const given = new Map<number, number>();
  jobs.forEach((input, index) => {
    const value = (
      typeof input === "object" && input !== null ? input : {}
    ) as Partial<FieldFormJobInput>;
    const at = `jobs.${String(index)}`;
    const number = typeof value.number === "string" ? value.number.trim() : "";
    const numberField = {
      number: fillText(p.jobAt, { seq: index + 1 }),
      field: texts.printFields.number,
    };
    if (number === "")
      refuse(fillText(p.required, numberField), `${at}.number`);
    if (number.length > LIMITS.formLabel)
      refuse(
        fillText(p.textLong, { ...numberField, max: LIMITS.formLabel }),
        `${at}.number`
      );
    const job = value.job ?? null;
    if (!isRecordRef(job))
      refuse(
        fillText(p.refInvalid, { number, field: texts.printFields.job }),
        `${at}.job`
      );
    const slot = dayList.jobs.findIndex((entry) => sameRef(entry.job, job));
    if (slot < 0) refuse(fillText(p.jobUnknown, { number }), `${at}.job`);
    if (given.has(slot)) refuse(fillText(p.jobTwice, { number }), `${at}.job`);
    given.set(slot, index);
  });
  const forms = dayList.jobs.map((entry, slot) => {
    const index = given.get(slot);
    if (index === undefined)
      return refuse(fillText(p.jobMissing, { seq: entry.seq }), "jobs");
    const input = jobs[index] as FieldFormJobInput;
    return formOf(
      texts,
      { ...input, number: input.number.trim() },
      index,
      entry
    );
  });
  return {
    resource: dayList.resource,
    resourceName: dayList.resourceName,
    day: dayList.day,
    dayLabel: dayLabelOf(dayList.day),
    note: dayList.note,
    list: forms.map((form) => ({
      seq: form.seq,
      job: form.job,
      number: form.number,
      kind: form.kind,
      start: form.start,
      end: form.end,
      customerName: form.customer.name,
      phone: form.customer.phone,
      address: form.customer.address,
      summary: form.complaint.split(/\r?\n/u)[0] as string,
      objectName: form.object?.name ?? "",
      note: form.note,
    })),
    forms,
  };
};

export { buildPrintPack };
