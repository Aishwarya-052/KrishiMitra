const FIELD_ALIASES = {
  state: ["state"],
  district: ["district"],
  market: ["market", "marketname", "apmc"],
  commodity: ["commodity"],
  variety: ["variety"],
  arrivalDate: ["arrivaldate", "date"],
  minPrice: ["minprice", "minimumprice"],
  maxPrice: ["maxprice", "maximumprice"],
  modalPrice: ["modalprice"],
};

function normalizedKey(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function recordValue(record, aliases) {
  for (const [key, value] of Object.entries(record)) {
    if (aliases.includes(normalizedKey(key))) return value;
  }
  return null;
}

function textValue(value) {
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();
    return text || null;
  }
  return null;
}

function priceValue(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).replaceAll(",", "").trim();
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function isoDate(value) {
  const text = textValue(value);
  if (!text) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (iso) return text;
  const indian = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (!indian) return text;
  return `${indian[3]}-${indian[2].padStart(2, "0")}-${indian[1].padStart(2, "0")}`;
}

export function normalizeMandiRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return null;
  const state = textValue(recordValue(record, FIELD_ALIASES.state));
  const district = textValue(recordValue(record, FIELD_ALIASES.district));
  const market = textValue(recordValue(record, FIELD_ALIASES.market));
  const commodity = textValue(recordValue(record, FIELD_ALIASES.commodity));
  const arrivalDate = isoDate(recordValue(record, FIELD_ALIASES.arrivalDate));
  if (!state || !district || !market || !commodity || !arrivalDate) return null;

  return {
    state,
    district,
    market,
    commodity,
    variety: textValue(recordValue(record, FIELD_ALIASES.variety)),
    arrivalDate,
    minPrice: priceValue(recordValue(record, FIELD_ALIASES.minPrice)),
    maxPrice: priceValue(recordValue(record, FIELD_ALIASES.maxPrice)),
    modalPrice: priceValue(recordValue(record, FIELD_ALIASES.modalPrice)),
  };
}
