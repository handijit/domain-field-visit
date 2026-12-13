// Every sentence a user reads, in Turkish, in one place. A program passes `texts` to replace any
// of them (its own words: "Teknisyen", "Ekip", "Föy"); `{name}` marks a value filled in.

const FIELD_VISIT_TEXTS = {
  dayLists: {
    notFound:
      "Gün listesi bulunamadı; silinmiş olabilir. Listeyi yenileyip yeniden seçin.",
    resourceInvalid:
      "Kaynak geçersiz: türü ve kimliği birlikte verilmeli (ör. scheduling.resource).",
    resourceNameLong: "Kaynak adı en çok {max} karakter olabilir.",
    dayInvalid: "Gün geçersiz; GG.AA.YYYY biçiminde bir tarih seçin.",
    jobsInvalid: "İş listesi bir dizi olmalı.",
    jobsTooMany: "Bir gün listesinde en çok {max} iş olabilir.",
    jobInvalid:
      "{seq}. iş geçersiz: türü ve kimliği birlikte verilmeli (ör. workorder.work_order).",
    jobTwice: "{seq}. iş listede iki kez var.",
    timeInvalid: "{seq}. işin saati geçersiz; SS:DD biçiminde yazın.",
    endBeforeStart: "{seq}. işin bitiş saati başlangıçtan önce olamaz.",
    jobNoteLong: "{seq}. işin notu en çok {max} karakter olabilir.",
    noteLong: "Not en çok {max} karakter olabilir.",
    versionInvalid: "Sürüm geçersiz; kaydı yenileyip yeniden deneyin.",
    exists:
      "Bu kaynağın bu güne ait gün listesi zaten var; listeyi açıp onu düzenleyin.",
  },
  print: {
    jobsInvalid: "Saha formu bilgileri bir dizi olmalı.",
    jobAt: "{seq}. iş",
    jobMissing:
      "Listedeki {seq}. işin saha formu bilgisi yok; listeyi yenileyip yeniden basın.",
    jobUnknown:
      "{number} numaralı iş bu gün listesinde yok; listeyi yenileyip yeniden basın.",
    jobTwice: "{number} numaralı işin saha formu bilgisi iki kez verilmiş.",
    required: "{number}: {field} boş olamaz.",
    textLong: "{number}: {field} en çok {max} karakter olabilir.",
    listLong: "{number}: {field} en çok {max} satır olabilir.",
    refInvalid:
      "{number}: {field} geçersiz; türü ve kimliği birlikte verilmeli.",
    dayInvalid: "{number}: {field} geçersiz bir tarih.",
    invalid: "{number}: {field} geçersiz.",
    signatureCustomer: "Müşteri (ad, soyad, imza)",
    signatureTechnician: "Teknisyen (ad, soyad, imza)",
  },
  printFields: {
    job: "iş",
    number: "iş numarası",
    kind: "iş türü",
    customer: "müşteri",
    customerName: "müşteri adı",
    phone: "telefon",
    address: "adres",
    contactPerson: "ilgili kişi",
    object: "nesne",
    objectName: "nesne adı",
    serial: "seri numarası",
    objectLocation: "nesnenin yeri",
    complaint: "şikâyet",
    previous: "önceki müdahale",
    previousDay: "önceki müdahale günü",
    previousSummary: "önceki müdahalenin özeti",
    previousBy: "önceki müdahaleyi yapan",
    location: "konum",
    locationNote: "konum notu",
    locationPhoto: "konum fotoğrafı",
    faultCauses: "arıza kodu nedenleri",
    faultCode: "arıza kodu",
    faultLabel: "arıza nedeni",
    formFields: "form alanları",
    fieldCode: "alan kodu",
    fieldLabel: "alan adı",
    fieldKind: "alan türü",
    fieldUnit: "alan birimi",
    fieldPrevious: "alanın önceki değeri",
    fieldOptions: "alanın seçenekleri",
    checklist: "kontrol listesi",
    signatureLabels: "imza alanları",
  },
  queries: {
    dayInvalid: "Gün geçersiz; GG.AA.YYYY biçiminde bir tarih seçin.",
    rangeInverted: "Başlangıç günü bitiş gününden sonra olamaz.",
    page: "Sayfa boyu 1 ile {max} arasında, başlangıç sıfır ya da daha büyük olmalı.",
    refInvalid: "Kayıt geçersiz: türü ve kimliği birlikte verilmeli.",
  },
};

/** Every sentence, group by group. */
type FieldVisitTexts = {
  readonly [Group in keyof typeof FIELD_VISIT_TEXTS]: {
    readonly [Key in keyof (typeof FIELD_VISIT_TEXTS)[Group]]: string;
  };
};

/** Any of the sentences replaced, group by group. */
type FieldVisitTextOverrides = {
  readonly [Group in keyof FieldVisitTexts]?: Partial<FieldVisitTexts[Group]>;
};

/** The sentences with a program's replacements over them. */
const mergeFieldVisitTexts = (
  overrides: FieldVisitTextOverrides = {}
): FieldVisitTexts => {
  const merged: Record<string, Record<string, string>> = {};
  for (const [group, sentences] of Object.entries(FIELD_VISIT_TEXTS))
    merged[group] = {
      ...sentences,
      ...(overrides[group as keyof FieldVisitTexts] as Record<string, string>),
    };
  return merged as FieldVisitTexts;
};

/** A sentence with its `{name}` marks filled in; a mark without a value stays as it is. */
const fillText = (
  text: string,
  values: Readonly<Record<string, string | number>> = {}
): string =>
  text.replace(/\{(\w+)\}/g, (mark, name: string) =>
    name in values ? String(values[name]) : mark
  );

export { FIELD_VISIT_TEXTS, fillText, mergeFieldVisitTexts };
export type { FieldVisitTextOverrides, FieldVisitTexts };
