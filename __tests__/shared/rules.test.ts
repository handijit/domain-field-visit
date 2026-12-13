import { describe, expect, test } from "vitest";

import { isRecordRef, isRecordType, sameRef } from "../../lib";
import { job, uid } from "../support/db";

describe("references", () => {
  test("a record type is `<short name>.<entity>` within 64 characters", () => {
    expect(isRecordType("workorder.work_order")).toBe(true);
    expect(isRecordType("a1.b_2")).toBe(true);
    expect(isRecordType("WorkOrder.x")).toBe(false);
    expect(isRecordType("workorder")).toBe(false);
    expect(isRecordType(`a.${"b".repeat(63)}`)).toBe(false);
    expect(isRecordType(3)).toBe(false);
  });

  test("a reference is a record type and a UUIDv7 id", () => {
    expect(isRecordRef(job(1))).toBe(true);
    expect(isRecordRef({ type: "a.b", id: "x" })).toBe(false);
    expect(isRecordRef({ type: "a", id: uid(1) })).toBe(false);
    expect(isRecordRef(null)).toBe(false);
    expect(isRecordRef("a.b")).toBe(false);
  });

  test("two references are the same record by type and id", () => {
    expect(sameRef(job(1), { ...job(1) })).toBe(true);
    expect(sameRef(job(1), job(2))).toBe(false);
    expect(sameRef(job(1), { type: "asset.object", id: job(1).id })).toBe(
      false
    );
    expect(sameRef(null, job(1))).toBe(false);
    expect(sameRef(job(1), null)).toBe(false);
  });
});
