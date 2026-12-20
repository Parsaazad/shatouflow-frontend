export function faDate(iso, withTime = true) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", withTime
    ? { timeZone: "Asia/Tehran", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }
    : { timeZone: "Asia/Tehran", year: "numeric", month: "long", day: "numeric" }).format(date);
}

export function toLocalInput(iso) {
  const date = iso ? new Date(iso) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalInput(value) {
  if (!value) return "";
  return new Date(value).toISOString();
}

export const KIND_LABEL = { clinic: "کلینیک", doctor: "پزشک" };
export const STATUS_LABEL = { active: "در حال پیگیری", lead: "سرنخ", inactive: "آرشیو" };
export const FOLLOW_STATUS = { scheduled: "زمان‌بندی‌شده", done: "انجام شد", skipped: "رد شد", overdue: "دیرکرد" };
export const ORDER_STATUS = {
  draft: "پیش‌نویس",
  confirmed: "تأییدشده",
  in_progress: "در جریان",
  waiting: "در انتظار",
  done: "تمام",
  cancelled: "لغو",
};

export const CHANNELS = [
  { id: "call", label: "تماس تلفنی" },
  { id: "visit", label: "بازدید حضوری" },
  { id: "whatsapp", label: "پیام‌رسان" },
  { id: "meeting", label: "جلسه" },
  { id: "other", label: "سایر" },
];

export const BRAND_TONE = {
  shatou: "bg-brand-shatou-soft text-brand-shatou border-brand-shatou/30",
  aiser: "bg-brand-aiser-soft text-brand-aiser border-brand-aiser/30",
  ossteo: "bg-brand-ossteo-soft text-brand-ossteo border-brand-ossteo/30",
  flotecno: "bg-brand-flotecno-soft text-brand-flotecno border-brand-flotecno/30",
};

export function emptyCustomer() {
  return {
    name: "",
    kind: "clinic",
    phone: "",
    city: "",
    neighborhood: "",
    specialty: "",
    notes: "",
    status: "active",
    brands: [],
    products: [],
    brand_other: {},
    general_interests: [],
  };
}
