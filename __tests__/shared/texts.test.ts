import { describe, expect, test } from "vitest";

import {
  FIELD_VISIT_REFUSAL_CODES,
  FIELD_VISIT_TEXTS,
  FieldVisitError,
  fieldVisitError,
  fillText,
  isFieldVisitError,
  mergeFieldVisitTexts,
  reviveFieldVisitError,
} from "../../lib";

describe("the texts", () => {
  test("every sentence is Turkish text, and a program replaces any of them", () => {
    for (const group of Object.values(FIELD_VISIT_TEXTS))
      for (const sentence of Object.values(group))
        expect(sentence.trim()).not.toBe("");
    const texts = mergeFieldVisitTexts({ printFields: { object: "cihaz" } });
    expect(texts.printFields.object).toBe("cihaz");
    expect(texts.printFields.serial).toBe("seri numarası");
    expect(mergeFieldVisitTexts()).toEqual(FIELD_VISIT_TEXTS);
  });

  test("fills its marks and leaves a mark without a value", () => {
    expect(fillText("{seq}. iş, en çok {max}", { seq: 3 })).toBe(
      "3. iş, en çok {max}"
    );
    expect(fillText("sabit")).toBe("sabit");
  });
});

describe("the refusal", () => {
  test("is data's ServiceError, recognised across copies and rebuilt across a process", () => {
    const error = new FieldVisitError("Gün geçersiz.", "INVALID", {
      fields: [{ field: "day", message: "Gün geçersiz." }],
    });
    expect(error.name).toBe("FieldVisitError");
    expect(isFieldVisitError(error)).toBe(true);
    expect(isFieldVisitError(new Error("x"))).toBe(false);
    const revived = reviveFieldVisitError({
      name: "FieldVisitError",
      code: "CONFLICT",
      message: "Var.",
      fields: [],
      details: { reason: "exists", dayListId: "x" },
    });
    expect(revived).toBeInstanceOf(FieldVisitError);
    expect(revived.code).toBe("CONFLICT");
    expect(revived.details).toEqual({ reason: "exists", dayListId: "x" });
    expect(new FieldVisitError("x", "NOT_FOUND").fields).toEqual([]);
  });

  test("names its reason and carries the code ORTAK §10 gives it", () => {
    expect(FIELD_VISIT_REFUSAL_CODES).toEqual({
      invalid: "INVALID",
      notFound: "NOT_FOUND",
      exists: "CONFLICT",
    });
    const one = fieldVisitError("exists", "Var.", {
      field: "day",
      details: { dayListId: "x" },
    });
    expect([one.code, one.fields, one.details]).toEqual([
      "CONFLICT",
      [{ field: "day", message: "Var." }],
      { reason: "exists", dayListId: "x" },
    ]);
    const many = fieldVisitError("invalid", "İki alan.", {
      fields: [
        { field: "a", message: "A" },
        { field: "b", message: "B" },
      ],
    });
    expect(many.fields).toHaveLength(2);
    expect(fieldVisitError("notFound", "Yok.").fields).toEqual([]);
  });
});
