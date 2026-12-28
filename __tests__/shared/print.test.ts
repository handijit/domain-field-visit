import { describe, expect, test } from "vitest";

import { buildPrintPack, mergeFieldVisitTexts } from "../../lib";
import type { DayList, FieldFormJobInput } from "../../lib";
import { job, object, tech, uid } from "../support/db";
import { why } from "../support/refusal";

const dayList: DayList = {
  id: uid(0xd01) as DayList["id"],
  version: 1,
  resource: tech(1),
  resourceName: "Ali Usta",
  day: "2026-11-13",
  jobs: [
    { job: job(1), seq: 1, start: "09:00", end: "10:00", note: "Önce ara" },
    { job: job(2), seq: 2, start: null, end: null, note: "" },
  ],
  note: "Araç 34 ABC 12",
  createdAt: "2026-11-12T15:00:00.000Z",
  updatedAt: "2026-11-12T15:00:00.000Z",
};

const full: FieldFormJobInput = {
  job: job(1),
  number: " İE-2026-0042 ",
  kind: "Periyodik bakım",
  customer: {
    name: "Gül Apartmanı",
    phone: "0532 000 00 00",
    address: "Moda Cad. 5, Kadıköy",
    contactPerson: "Yönetici Ayşe",
  },
  object: {
    object: object(1),
    name: "Kombi",
    serial: "SN-1",
    location: "Banyo",
  },
  complaint: "Petek ısınmıyor\nAkşam saatlerinde",
  previous: { day: "2026-10-10", summary: "Filtre temizlendi", by: "Veli" },
  location: {
    note: "Anahtar kapıcıda",
    photo: { type: "attachment.document", id: uid(0xe01) },
  },
  faultCauses: [{ code: "E12", label: "Ateşleme hatası" }],
  formFields: [
    {
      code: "basinc",
      label: "Su basıncı",
      kind: "number",
      unit: "bar",
      previous: "1,5",
    },
    {
      code: "baca",
      label: "Baca bağlantısı",
      kind: "yes_no",
      options: ["Uygun", "Uygun değil"],
    },
  ],
  checklist: ["Gaz kaçağı", "Baca"],
  signatureLabels: ["Ev sahibi", "Teknisyen"],
};
const bare: FieldFormJobInput = {
  job: job(2),
  number: "İE-2026-0043",
  customer: { name: "Can Öz" },
};

/** The refusal of a print with one job's details replaced. */
const refusal = (patch: Record<string, unknown>, index = 0) =>
  why(() =>
    buildPrintPack(
      dayList,
      [full, bare].map((input, n) =>
        n === index ? ({ ...input, ...patch } as FieldFormJobInput) : input
      )
    )
  );

describe("buildPrintPack", () => {
  test("puts the forms in the list's order with every part and the day's heading", () => {
    const pack = buildPrintPack(dayList, [bare, full]);
    expect(pack.dayLabel).toBe("13.11.2026 Cuma");
    expect(pack.resource).toEqual(tech(1));
    expect(pack.resourceName).toBe("Ali Usta");
    expect(pack.note).toBe("Araç 34 ABC 12");
    const [first, second] = pack.forms;
    expect(first).toEqual({
      seq: 1,
      job: job(1),
      number: "İE-2026-0042",
      kind: "Periyodik bakım",
      start: "09:00",
      end: "10:00",
      note: "Önce ara",
      customer: {
        name: "Gül Apartmanı",
        phone: "0532 000 00 00",
        address: "Moda Cad. 5, Kadıköy",
        contactPerson: "Yönetici Ayşe",
      },
      object: {
        object: object(1),
        name: "Kombi",
        serial: "SN-1",
        location: "Banyo",
      },
      complaint: "Petek ısınmıyor\nAkşam saatlerinde",
      previous: { day: "2026-10-10", summary: "Filtre temizlendi", by: "Veli" },
      location: {
        note: "Anahtar kapıcıda",
        photo: { type: "attachment.document", id: uid(0xe01) },
      },
      faultCauses: [{ code: "E12", label: "Ateşleme hatası" }],
      formFields: [
        {
          code: "basinc",
          label: "Su basıncı",
          kind: "number",
          unit: "bar",
          previous: "1,5",
          options: [],
        },
        {
          code: "baca",
          label: "Baca bağlantısı",
          kind: "yes_no",
          unit: "",
          previous: "",
          options: ["Uygun", "Uygun değil"],
        },
      ],
      checklist: ["Gaz kaçağı", "Baca"],
      signatureLabels: ["Ev sahibi", "Teknisyen"],
    });
    expect(second).toEqual({
      seq: 2,
      job: job(2),
      number: "İE-2026-0043",
      kind: "",
      start: null,
      end: null,
      note: "",
      customer: { name: "Can Öz", phone: "", address: "", contactPerson: "" },
      object: null,
      complaint: "",
      previous: null,
      location: { note: "", photo: null },
      faultCauses: [],
      formFields: [],
      checklist: [],
      signatureLabels: [
        "Müşteri (ad, soyad, imza)",
        "Teknisyen (ad, soyad, imza)",
      ],
    });
    expect(pack.list).toEqual([
      {
        seq: 1,
        job: job(1),
        number: "İE-2026-0042",
        kind: "Periyodik bakım",
        start: "09:00",
        end: "10:00",
        customerName: "Gül Apartmanı",
        phone: "0532 000 00 00",
        address: "Moda Cad. 5, Kadıköy",
        summary: "Petek ısınmıyor",
        objectName: "Kombi",
        note: "Önce ara",
      },
      expect.objectContaining({ seq: 2, summary: "", objectName: "" }),
    ]);
  });

  test("takes the program's words, an object without a record and null parts as none", () => {
    const texts = mergeFieldVisitTexts({
      print: { signatureCustomer: "Bina yetkilisi" },
    });
    const pack = buildPrintPack(
      dayList,
      [
        { ...full, object: { name: " Klima " } },
        { ...bare, location: null, previous: null, object: null },
      ],
      texts
    );
    expect(pack.forms[0]?.object).toEqual({
      object: null,
      name: "Klima",
      serial: "",
      location: "",
    });
    expect(pack.forms[1]?.signatureLabels[0]).toBe("Bina yetkilisi");
    expect(pack.forms[1]?.location).toEqual({ note: "", photo: null });
    expect(pack.forms[1]?.object).toBeNull();
  });

  // Guard: the paper read "+905321112233", as the card keeps it.
  test("gives the telephone the way it is read out, a foreign one as it was typed", () => {
    const phones = (phone: string): (string | undefined)[] => {
      const { list, forms } = buildPrintPack(dayList, [
        { ...full, customer: { name: "Gül Apartmanı", phone } },
        bare,
      ]);
      return [list[0]?.phone, forms[0]?.customer.phone];
    };
    for (const stored of ["+905321112233", "0532 111 22 33"])
      expect(phones(stored)).toEqual(["0532 111 22 33", "0532 111 22 33"]);
    expect(phones("+4917612345678")).toEqual([
      "+4917612345678",
      "+4917612345678",
    ]);
  });

  test("heads every day of the week by its Turkish name", () => {
    const days = [
      ["2026-11-09", "09.11.2026 Pazartesi"],
      ["2026-11-15", "15.11.2026 Pazar"],
      ["2024-02-29", "29.02.2024 Perşembe"],
    ];
    for (const [day, label] of days)
      expect(
        buildPrintPack({ ...dayList, day: day!, jobs: [] }, []).dayLabel
      ).toBe(label);
  });

  test("an empty day list prints an empty pack", () => {
    expect(buildPrintPack({ ...dayList, jobs: [] }, [])).toMatchObject({
      list: [],
      forms: [],
    });
  });

  test("needs every job of the list once and no other", () => {
    expect(why(() => buildPrintPack(dayList, "x" as never))).toEqual({
      code: "INVALID",
      message: "Saha formu bilgileri bir dizi olmalı.",
      field: "jobs",
      reason: "invalid",
    });
    expect(why(() => buildPrintPack(dayList, [full])).message).toBe(
      "Listedeki 2. işin saha formu bilgisi yok; listeyi yenileyip yeniden basın."
    );
    expect(
      why(() => buildPrintPack(dayList, [full, bare, full]))
    ).toMatchObject({
      message:
        "İE-2026-0042 numaralı işin saha formu bilgisi iki kez verilmiş.",
      field: "jobs.2.job",
    });
    expect(
      why(() => buildPrintPack(dayList, [full, { ...bare, job: job(9) }]))
        .message
    ).toBe(
      "İE-2026-0043 numaralı iş bu gün listesinde yok; listeyi yenileyip yeniden basın."
    );
    expect(refusal({ job: { type: "x", id: "y" } }, 1)).toEqual({
      code: "INVALID",
      message: "İE-2026-0043: iş geçersiz; türü ve kimliği birlikte verilmeli.",
      field: "jobs.1.job",
      reason: "invalid",
    });
    expect(refusal({ number: "  " })).toMatchObject({
      message: "1. iş: iş numarası boş olamaz.",
      field: "jobs.0.number",
    });
    expect(refusal({ number: "N".repeat(301) })).toMatchObject({
      message: "1. iş: iş numarası en çok 300 karakter olabilir.",
      field: "jobs.0.number",
    });
    expect(refusal({ number: 7 }).field).toBe("jobs.0.number");
    expect(refusal({ job: undefined }).field).toBe("jobs.0.job");
    expect(
      why(() => buildPrintPack(dayList, [null as never, bare])).message
    ).toBe("1. iş: iş numarası boş olamaz.");
  });

  test("checks each part of a job's details, naming the job and the part", () => {
    const cases: [Record<string, unknown>, string, string][] = [
      [
        { customer: null },
        "İE-2026-0042: müşteri geçersiz.",
        "jobs.0.customer",
      ],
      [{ customer: [] }, "İE-2026-0042: müşteri geçersiz.", "jobs.0.customer"],
      [
        { customer: { name: " " } },
        "İE-2026-0042: müşteri adı boş olamaz.",
        "jobs.0.customerName",
      ],
      [
        { customer: {} },
        "İE-2026-0042: müşteri adı boş olamaz.",
        "jobs.0.customerName",
      ],
      [
        { customer: { name: "A", phone: 5 } },
        "İE-2026-0042: telefon geçersiz.",
        "jobs.0.phone",
      ],
      [
        { customer: { name: "A".repeat(301) } },
        "İE-2026-0042: müşteri adı en çok 300 karakter olabilir.",
        "jobs.0.customerName",
      ],
      [
        { complaint: "x".repeat(4001) },
        "İE-2026-0042: şikâyet en çok 4000 karakter olabilir.",
        "jobs.0.complaint",
      ],
      [{ object: 7 }, "İE-2026-0042: nesne geçersiz.", "jobs.0.object"],
      [{ object: [] }, "İE-2026-0042: nesne geçersiz.", "jobs.0.object"],
      [
        { object: { name: "x", object: { type: "asset.object" } } },
        "İE-2026-0042: nesne geçersiz; türü ve kimliği birlikte verilmeli.",
        "jobs.0.object",
      ],
      [
        { object: { name: "" } },
        "İE-2026-0042: nesne adı boş olamaz.",
        "jobs.0.objectName",
      ],
      [
        { object: { name: "x", serial: 9 } },
        "İE-2026-0042: seri numarası geçersiz.",
        "jobs.0.serial",
      ],
      [
        { previous: "dün" },
        "İE-2026-0042: önceki müdahale geçersiz.",
        "jobs.0.previous",
      ],
      [
        { previous: { day: "2026-02-30", summary: "x" } },
        "İE-2026-0042: önceki müdahale günü geçersiz bir tarih.",
        "jobs.0.previousDay",
      ],
      [
        { previous: { day: "2026-02-28" } },
        "İE-2026-0042: önceki müdahalenin özeti boş olamaz.",
        "jobs.0.previousSummary",
      ],
      [{ location: 3 }, "İE-2026-0042: konum geçersiz.", "jobs.0.location"],
      [
        { location: { photo: { id: uid(1) } } },
        "İE-2026-0042: konum fotoğrafı geçersiz; türü ve kimliği birlikte verilmeli.",
        "jobs.0.locationPhoto",
      ],
      [
        { faultCauses: "E1" },
        "İE-2026-0042: arıza kodu nedenleri geçersiz.",
        "jobs.0.faultCauses",
      ],
      [
        { faultCauses: [[]] },
        "İE-2026-0042: arıza kodu nedenleri geçersiz.",
        "jobs.0.faultCauses",
      ],
      [
        { faultCauses: [{ code: "E1" }] },
        "İE-2026-0042: arıza nedeni boş olamaz.",
        "jobs.0.faultLabel",
      ],
      [
        { faultCauses: Array.from({ length: 501 }, () => ({})) },
        "İE-2026-0042: arıza kodu nedenleri en çok 500 satır olabilir.",
        "jobs.0.faultCauses",
      ],
      [
        { formFields: [{ label: "x" }] },
        "İE-2026-0042: alan kodu boş olamaz.",
        "jobs.0.fieldCode",
      ],
      [
        { formFields: ["x"] },
        "İE-2026-0042: form alanları geçersiz.",
        "jobs.0.formFields",
      ],
      [
        { formFields: [{ code: "a", label: "A", options: ["", "b"] }] },
        "İE-2026-0042: alanın seçenekleri boş olamaz.",
        "jobs.0.fieldOptions",
      ],
      [
        { checklist: ["ok", " "] },
        "İE-2026-0042: kontrol listesi boş olamaz.",
        "jobs.0.checklist",
      ],
      [
        { signatureLabels: [3] },
        "İE-2026-0042: imza alanları geçersiz.",
        "jobs.0.signatureLabels",
      ],
      [{ kind: {} }, "İE-2026-0042: iş türü geçersiz.", "jobs.0.kind"],
    ];
    for (const [patch, message, field] of cases)
      expect(refusal(patch), JSON.stringify(patch).slice(0, 80)).toEqual({
        code: "INVALID",
        message,
        field,
        reason: "invalid",
      });
  });
});
