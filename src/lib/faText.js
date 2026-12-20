// Display-only: Gregorian ISO dates -> Jalali, Latin digits -> Persian. Used for older stored report messages/cards.
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function jalali(y, m, d) {
  const dt = new Date(Date.UTC(+y, +m - 1, +d, 12));
  if (Number.isNaN(dt.getTime())) return `${y}-${m}-${d}`;
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(dt);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value || "";
  return `${get("year").replace(/\D/g, "")}/${get("month")}/${get("day")}`;
}

export function faText(value) {
  if (value == null) return "";
  return String(value)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?\b/g, (_, y, m, d) => (+y > 1900 ? jalali(y, m, d) : `${y}/${m}/${d}`))
    .replace(/\d/g, (c) => FA_DIGITS[c]);
}
