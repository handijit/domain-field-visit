import { isCalendarDate } from "@handijitcom/data";
import type { JsonValue } from "@handijitcom/data";
import { createStore } from "@handijitcom/data/sqlite";
import type {
  DataContext,
  SqlStatement,
  SqlValue,
  Store,
} from "@handijitcom/data/sqlite";

import {
  fieldVisitError,
  fillText,
  isRecordRef,
  LIMITS,
  mergeFieldVisitTexts,
} from "@handijitcom/domain-field-visit";
import type {
  FieldVisitEvent,
  FieldVisitRefusal,
  FieldVisitTextOverrides,
  FieldVisitTexts,
  RecordRef,
} from "@handijitcom/domain-field-visit";

import { FIELD_VISIT_TABLES } from "./tables";

/** Options of `createFieldVisitService`. */
type FieldVisitServiceOptions = {
  /**
   * Told of every write inside its transaction (`@handijitcom/engine-kit`'s `events.emit` fits);
   * a hook that throws undoes the write.
   */
  onEvent?: (event: FieldVisitEvent) => void;
  /** The program's words over `FIELD_VISIT_TEXTS`. */
  texts?: FieldVisitTextOverrides;
};

/** What every part of the service shares. */
type Internals = {
  readonly data: DataContext;
  readonly texts: FieldVisitTexts;
  readonly stores: { readonly dayList: Store };
  readonly emit: (event: FieldVisitEvent) => void;
  readonly get: <T>(sql: string, ...params: SqlValue[]) => T | undefined;
  readonly all: <T>(sql: string, ...params: SqlValue[]) => T[];
  /** A refusal with its sentence, the field it belongs to and its details. */
  readonly fail: (
    reason: FieldVisitRefusal,
    message: string,
    field: string,
    details?: Readonly<Record<string, JsonValue>>
  ) => never;
  /** A text no longer than `max`, trimmed; refused on `field` with `message` otherwise. */
  readonly text: (
    value: unknown,
    max: number,
    field: string,
    message: string
  ) => string;
  /** A calendar day (`YYYY-MM-DD`); refused on `field` with `message` (default the queries') otherwise. */
  readonly day: (value: unknown, field: string, message?: string) => string;
  /** A polymorphic reference, copied; refused on `field` with `message` otherwise. */
  readonly ref: (value: unknown, field: string, message: string) => RecordRef;
  /** A page's limit and offset, checked. */
  readonly page: (query: { limit?: number; offset?: number }) => {
    limit: number;
    offset: number;
  };
};

const makeInternals = (
  data: DataContext,
  options: FieldVisitServiceOptions
): Internals => {
  const texts = mergeFieldVisitTexts(options.texts);
  // Prepared once per SQL text: the service's statements are a fixed set.
  const statements = new Map<string, SqlStatement>();
  const prepare = (sql: string): SqlStatement => {
    let statement = statements.get(sql);
    if (statement === undefined) {
      statement = data.db.prepare(sql);
      statements.set(sql, statement);
    }
    return statement;
  };
  const fail: Internals["fail"] = (reason, message, field, details) => {
    throw fieldVisitError(reason, message, {
      field,
      ...(details === undefined ? {} : { details }),
    });
  };
  return {
    data,
    texts,
    stores: { dayList: createStore(data, FIELD_VISIT_TABLES.dayList) },
    emit: (event) => options.onEvent?.(event),
    get: <T>(sql: string, ...params: SqlValue[]) =>
      prepare(sql).get(...params) as T | undefined,
    all: <T>(sql: string, ...params: SqlValue[]) =>
      prepare(sql).all(...params) as T[],
    fail,
    day: (value, field, message = texts.queries.dayInvalid) =>
      isCalendarDate(value) ? value : fail("invalid", message, field),
    text: (value, max, field, message) => {
      const text = typeof value === "string" ? value.trim() : "";
      if (text.length > max) fail("invalid", fillText(message, { max }), field);
      return text;
    },
    ref: (value, field, message) =>
      isRecordRef(value)
        ? { type: value.type, id: value.id }
        : fail("invalid", message, field),
    page: ({ limit = LIMITS.page.default, offset = 0 }) => {
      if (
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > LIMITS.page.max ||
        !Number.isSafeInteger(offset) ||
        offset < 0
      )
        fail(
          "invalid",
          fillText(texts.queries.page, { max: LIMITS.page.max }),
          "limit"
        );
      return { limit, offset };
    },
  };
};

export { makeInternals };
export type { FieldVisitServiceOptions, Internals };
