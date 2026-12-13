// The pure entry: ids, model, inputs and events, the limits, the refusal class, the sentences,
// the reference rules, the print data of a day's field forms and the bridge's method list. Loaded
// by main, the data process and a renderer alike; no SQL, no Node.
export { LIMITS } from "./shared/constants";
export {
  FIELD_VISIT_REFUSAL_CODES,
  FieldVisitError,
  fieldVisitError,
  isFieldVisitError,
  reviveFieldVisitError,
} from "./shared/errors";
export { FIELD_VISIT_METHODS, FIELD_VISIT_WRITES } from "./shared/methods";
export { buildPrintPack } from "./shared/print";
export { isRecordRef, isRecordType, sameRef } from "./shared/rules";
export {
  FIELD_VISIT_TEXTS,
  fillText,
  mergeFieldVisitTexts,
} from "./shared/texts";

export type { FieldVisitErrorCode, FieldVisitRefusal } from "./shared/errors";
export type { FieldVisitMethod } from "./shared/methods";
export type { FieldVisitTextOverrides, FieldVisitTexts } from "./shared/texts";
export type { FieldVisitEvent, FieldVisitEventType } from "./types/events";
export type { DayListId } from "./types/ids";
export type {
  DayListJobInput,
  DayListQuery,
  SaveDayListInput,
} from "./types/inputs";
export type {
  DayList,
  DayListJob,
  DayListSummary,
  Page,
  RecordRef,
} from "./types/model";
export type {
  FieldForm,
  FieldFormFieldInput,
  FieldFormJobInput,
  FieldFormObject,
  FieldFormObjectInput,
  PrintListRow,
  PrintPack,
} from "./types/print";
