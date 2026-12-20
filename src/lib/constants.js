export const DEPARTMENTS = [
  { value: "Marketing", label: "بازاریابی" },
  { value: "Sales", label: "فروش" },
  { value: "Commerce", label: "تجارت" },
  { value: "Administration", label: "اداری" },
  { value: "Finance", label: "مالی" },
  { value: "Human Resources", label: "منابع انسانی" },
  { value: "Technical", label: "فنی" },
  { value: "Design", label: "طراحی" },
  { value: "Management", label: "مدیریت" },
  { value: "Operations", label: "عملیات" },
];

export const TASK_TYPES = [
  { value: "Urgent", label: "فوری" },
  { value: "Meeting", label: "جلسه" },
  { value: "Content", label: "محتوا" },
  { value: "Technical", label: "فنی" },
  { value: "Design", label: "طراحی" },
  { value: "Support", label: "پشتیبانی" },
  { value: "Management", label: "مدیریت" },
  { value: "Research", label: "تحقیق" },
  { value: "SEO", label: "سئو" },
  { value: "Content Production", label: "تولید محتوا" },
  { value: "Programming", label: "برنامه‌نویسی" },
  { value: "Graphic Design", label: "طراحی گرافیک" },
  { value: "Finance", label: "مالی" },
  { value: "Coordination", label: "هماهنگی" },
  { value: "Follow Up", label: "پیگیری" },
  { value: "Unplanned Work", label: "کار غیربرنامه‌ریزی‌شده" },
];

export const PRIORITIES = [
  { value: "Low", label: "کم", color: "#3b82f6", bg: "bg-blue-100", text: "text-blue-700", border: "border-blue-200" },
  { value: "Medium", label: "متوسط", color: "#eab308", bg: "bg-yellow-100", text: "text-yellow-700", border: "border-yellow-200" },
  { value: "High", label: "بالا", color: "#f97316", bg: "bg-orange-100", text: "text-orange-700", border: "border-orange-200" },
  { value: "Urgent", label: "فوری", color: "#ef4444", bg: "bg-red-100", text: "text-red-700", border: "border-red-200" },
  { value: "Critical", label: "بحرانی", color: "#a855f7", bg: "bg-purple-100", text: "text-purple-700", border: "border-purple-200" },
];

export const TASK_STATUSES = [
  { value: "To Do", label: "در صف", bg: "bg-muted", text: "text-muted-foreground", dot: "bg-muted-foreground" },
  { value: "In Progress", label: "در حال انجام", bg: "bg-primary/15", text: "text-primary", dot: "bg-primary" },
  { value: "Paused", label: "متوقف شده", bg: "bg-warning-soft", text: "text-warning", dot: "bg-warning" },
  { value: "Blocked", label: "مسدود شده", bg: "bg-error-soft", text: "text-error", dot: "bg-error" },
  { value: "Done", label: "تکمیل شده", bg: "bg-success-soft", text: "text-success", dot: "bg-success" },
  { value: "Delayed", label: "با تأخیر", bg: "bg-warning-soft", text: "text-warning", dot: "bg-warning" },
];

export const PAUSE_REASONS = [
  { value: "Meeting", label: "جلسه", icon: "Users" },
  { value: "Urgent Interrupt", label: "توقف اضطراری", icon: "Zap" },
  { value: "Technical Problem", label: "مشکل فنی", icon: "Wrench" },
  { value: "Waiting For Response", label: "منتظر پاسخ همکار", icon: "Clock" },
  { value: "Waiting For File", label: "منتظر فایل یا اطلاعات", icon: "FileText" },
  { value: "Dependency Block", label: "مسدودی وابستگی", icon: "Link" },
  { value: "Need Manager Decision", label: "منتظر تأیید مدیر", icon: "UserCog" },
  { value: "Phone Call", label: "تماس یا هماهنگی فوری", icon: "Phone" },
  { value: "Helping Colleague", label: "کمک به همکار", icon: "HeartHandshake" },
  { value: "Quick Support", label: "کار پشتیبانی کوتاه", icon: "LifeBuoy" },
  { value: "Personal Break", label: "استراحت شخصی", icon: "Coffee" },
  { value: "End Of Workday", label: "پایان زمان کاری", icon: "Moon" },
  { value: "Other", label: "سایر", icon: "MoreHorizontal" },
];

export const QUICK_WORK_TYPES = [
  { value: "Phone Call", label: "تماس کوتاه" },
  { value: "Urgent Coordination", label: "هماهنگی فوری" },
  { value: "File Sending", label: "ارسال فایل" },
  { value: "Quick Data Extraction", label: "استخراج اطلاعات سریع" },
  { value: "Short Consultation", label: "مشورت کوتاه" },
  { value: "Helping Colleague", label: "کمک به همکار" },
  { value: "Urgent Request", label: "پاسخ به درخواست فوری" },
  { value: "Quick Review", label: "بررسی کوتاه" },
  { value: "Other", label: "سایر" },
];

export function getQuickWorkTypeLabel(value) {
  const t = QUICK_WORK_TYPES.find(t => t.value === value);
  return t ? t.label : value;
}

export function getPauseReasonLabel(value) {
  const r = PAUSE_REASONS.find(r => r.value === value);
  return r ? r.label : value;
}

export const ROLES = {
  super_admin: { label: "مدیر ارشد", icon: "Crown", color: "text-purple-600" },
  admin: { label: "مدیر کل", icon: "ShieldCheck", color: "text-blue-600" },
  manager: { label: "مدیر", icon: "ShieldCheck", color: "text-blue-600" },
  user: { label: "کارمند", icon: "User", color: "text-slate-600" },
  viewer: { label: "ناظر", icon: "Eye", color: "text-cyan-600" },
  employee: { label: "کارمند", icon: "User", color: "text-slate-600" },
};

export const DEFAULT_USERS = [
  { full_name: "امیرمسعود جوزدانی", job_title: "Marketing Manager", department: "Marketing", additional_role: "مدیر لاین شاتو", role: "manager", personal_link: "amirmasoud-j" },
  { full_name: "محدثه مرادی", job_title: "Marketing Specialist", department: "Marketing", role: "employee", personal_link: "mohaddeseh-m" },
  { full_name: "فامیا دهقان نیری", job_title: "Commerce Specialist", department: "Commerce", role: "employee", personal_link: "famiya-d" },
  { full_name: "معصومه حسین زاده", job_title: "Administrative Staff", department: "Administration", role: "employee", personal_link: "masoomeh-h" },
  { full_name: "نگین اکبری", job_title: "CEO Assistant", department: "Management", role: "employee", personal_link: "negin-a" },
  { full_name: "محمدرضا دهقان نیری", job_title: "Sales Specialist", department: "Sales", role: "employee", personal_link: "mohammadreza-d" },
  { full_name: "ساره شکاری", job_title: "CEO", department: "Management", role: "super_admin", personal_link: "sareh-sh" },
];

export function formatDuration(seconds) {
  if (!seconds || seconds < 0) return "۰د";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const toFa = (n) => n.toLocaleString("fa-IR");
  if (h > 0) return `${toFa(h)}س ${toFa(m)}د`;
  if (m > 0) return `${toFa(m)}د ${toFa(s)}ث`;
  return `${toFa(s)}ث`;
}

export function formatTimer(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const toFa = (n) => String(n).padStart(2, "0").replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
  return `${toFa(h)}:${toFa(m)}:${toFa(s)}`;
}

export function formatPersianDate(dateStr) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return dateStr;
  }
}

export function formatPersianDateTime(dateStr) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("fa-IR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return dateStr;
  }
}

export function getPriorityConfig(value) {
  return PRIORITIES.find(p => p.value === value) || PRIORITIES[1];
}

export function getStatusConfig(value) {
  return TASK_STATUSES.find(s => s.value === value) || TASK_STATUSES[0];
}

// نگاشت نام‌های جایگزین دپارتمان به مقدار استاندارد (مارکتینگ = بازاریابی)
const DEPARTMENT_ALIASES = {
  "مارکتینگ": "Marketing",
  "بازاریابی": "Marketing",
  "marketing": "Marketing",
};

export function getDepartmentLabel(value) {
  if (!value) return "";
  const canonical = DEPARTMENT_ALIASES[value] || value;
  const dept = DEPARTMENTS.find(d => d.value === canonical || d.label === canonical);
  return dept ? dept.label : value;
}

export function getTaskTypeLabel(value) {
  const type = TASK_TYPES.find(t => t.value === value);
  return type ? type.label : value;
}

export function getRoleConfig(value) {
  return ROLES[value] || ROLES.employee;
}

export function getInitials(name) {
  if (!name) return "؟";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) return parts[0][0] + parts[1][0];
  return name.substring(0, 2);
}