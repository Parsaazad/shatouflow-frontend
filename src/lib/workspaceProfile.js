import { Calendar, ClipboardList, Clock3, ListTodo, Sparkles, Users, Building2, Zap, AlertTriangle, ListChecks } from "lucide-react";

const FAMILIES = {
  sales: {
    label: "فروش کلینیک",
    homeLead: "صف پیگیری پزشکان و سفارش‌های امروز شما.",
    showOrders: true,
    showCrm: true,
    homeBlocks: ["crmFollowups", "crmShortcuts", "startWork", "todayTasks", "highPriority", "active"],
    stt: {
      followHappened: "مثلاً با مسئول خرید کلینیک نور صحبت شد؛ به تایتان علاقه‌مندند.",
      followRemaining: "مثلاً ارسال کاتالوگ آیسر و هماهنگی دمو شاتو تا سه‌شنبه.",
      customerNotes: "مثلاً تصمیم‌گیر اصلی خانم منشی است؛ بعدازظهرها در دسترس‌ترند.",
      orderNotes: "مثلاً تحویل با فاکتور رسمی، پیگیری موجودی اباتمنت.",
      daily: "مثلاً سه ویزیت کلینیک، دو پیگیری قیمت، یک سفارش آیسر ثبت شد.",
    },
  },
  commerce: {
    label: "تجارت و تأمین",
    homeLead: "سفارش‌ها، موجودی و هماهنگی تأمین برای کلینیک‌ها.",
    showOrders: true,
    showCrm: true,
    homeBlocks: ["crmShortcuts", "crmFollowups", "startWork", "todayTasks", "highPriority", "active"],
    stt: {
      followHappened: "مثلاً تأیید پیش‌فاکتور و زمان ارسال با کلینیک هماهنگ شد.",
      followRemaining: "مثلاً پیگیری ترخیص و اعلام زمان تحویل.",
      customerNotes: "مثلاً شرایط پرداخت ۳۰ روزه؛ ارسال فقط با فاکتور.",
      orderNotes: "مثلاً تعداد، قیمت واحد و شماره پیش‌فاکتور را بگویید.",
      daily: "مثلاً ثبت دو سفارش، پیگیری بار و هماهنگی با فروش.",
    },
  },
  marketing: {
    label: "بازاریابی",
    homeLead: "وظایف محتوا، کمپین و هماهنگی لاین شاتو.",
    showOrders: false,
    showCrm: true,
    homeBlocks: ["startWork", "todayTasks", "highPriority", "delegated", "crmFollowups", "active"],
    stt: {
      followHappened: "مثلاً جلسه معرفی شاتو برگزار شد؛ درخواست دمو دادند.",
      followRemaining: "مثلاً ارسال لینک دمو و هماهنگی محتوا.",
      customerNotes: "مثلاً علاقه‌مند به دستیار کلینیک؛ کانال اینستاگرام فعال است.",
      orderNotes: "مثلاً درخواست دمو یا پلن قیمت.",
      daily: "مثلاً تولید محتوا، هماهنگی کمپین و پیگیری لیدها.",
    },
  },
  administration: {
    label: "اداری",
    homeLead: "هماهنگی داخلی، پیگیری نامه‌ها و پشتیبانی تیم.",
    showOrders: false,
    showCrm: false,
    homeBlocks: ["startWork", "todayTasks", "delegated", "highPriority", "active"],
    stt: {
      followHappened: "مثلاً هماهنگی جلسه و ارسال دعوت‌نامه انجام شد.",
      followRemaining: "مثلاً پیگیری تأیید مدیر تا پایان وقت اداری.",
      customerNotes: "نکات اداری پرونده را بگویید.",
      orderNotes: "توضیح سفارش یا نامه را بگویید.",
      daily: "مثلاً هماهنگی جلسات، بایگانی و پیگیری نامه‌ها.",
    },
  },
  management: {
    label: "مدیریت",
    homeLead: "نمای تیم، فروش کلینیک و کارهای باز.",
    showOrders: true,
    showCrm: true,
    homeBlocks: ["team", "crmFollowups", "crmShortcuts", "startWork", "highPriority", "blocked", "active"],
    stt: {
      followHappened: "مثلاً جمع‌بندی جلسه با کلینیک و تصمیم بعدی.",
      followRemaining: "مثلاً واگذاری پیگیری به مسئول فروش.",
      customerNotes: "نکته مدیریتی پایدار درباره این پرونده.",
      orderNotes: "شرایط تجاری یا اولویت تحویل.",
      daily: "مثلاً جلسات مدیریت، تصمیم‌ها و پیگیری تیم.",
    },
  },
  technical: {
    label: "فنی",
    homeLead: "وظایف فنی، مسدودی‌ها و کارهای در جریان.",
    showOrders: false,
    showCrm: false,
    homeBlocks: ["startWork", "todayTasks", "blocked", "highPriority", "active"],
    stt: {
      followHappened: "شرح کار فنی انجام‌شده را بگویید.",
      followRemaining: "قدم فنی بعدی را بگویید.",
      customerNotes: "نکته فنی پرونده.",
      orderNotes: "مشخصات فنی سفارش.",
      daily: "مثلاً رفع باگ، راه‌اندازی و پشتیبانی فنی.",
    },
  },
  design: {
    label: "طراحی",
    homeLead: "خروجی‌های طراحی و وظایف گرافیک.",
    showOrders: false,
    showCrm: false,
    homeBlocks: ["startWork", "todayTasks", "highPriority", "delegated", "active"],
    stt: {
      followHappened: "وضعیت خروجی طراحی را بگویید.",
      followRemaining: "بازبینی یا نسخه بعدی.",
      customerNotes: "نکته برند یا هویت بصری.",
      orderNotes: "توضیح آیتم طراحی.",
      daily: "مثلاً طراحی پست، اصلاح فایل و تحویل نسخه.",
    },
  },
  finance: {
    label: "مالی",
    homeLead: "پیگیری مالی، فاکتور و تسویه.",
    showOrders: true,
    showCrm: true,
    homeBlocks: ["crmShortcuts", "startWork", "todayTasks", "highPriority", "active"],
    stt: {
      followHappened: "مثلاً فاکتور ارسال شد؛ منتظر واریز هستیم.",
      followRemaining: "مثلاً پیگیری وصول تا پنجشنبه.",
      customerNotes: "شرایط پرداخت و اعتبار.",
      orderNotes: "مبلغ، تخفیف و شماره فاکتور.",
      daily: "مثلاً ثبت فاکتور، پیگیری وصول و گزارش مالی.",
    },
  },
  hr: {
    label: "منابع انسانی",
    homeLead: "هماهنگی افراد، حضور و کارهای پرسنلی.",
    showOrders: false,
    showCrm: false,
    homeBlocks: ["startWork", "todayTasks", "delegated", "highPriority", "active"],
    stt: {
      followHappened: "نتیجه هماهنگی پرسنلی را بگویید.",
      followRemaining: "قدم بعدی منابع انسانی.",
      customerNotes: "یادداشت مرتبط.",
      orderNotes: "توضیح.",
      daily: "مثلاً هماهنگی نیرو، حضور و پیگیری پرسنلی.",
    },
  },
  operations: {
    label: "عملیات",
    homeLead: "کارهای عملیاتی امروز و هماهنگی اجرا.",
    showOrders: true,
    showCrm: true,
    homeBlocks: ["startWork", "todayTasks", "crmFollowups", "highPriority", "active"],
    stt: {
      followHappened: "وضعیت اجرا را بگویید.",
      followRemaining: "قدم عملیاتی بعدی.",
      customerNotes: "نکته اجرایی پرونده.",
      orderNotes: "شرایط تحویل و اجرا.",
      daily: "مثلاً هماهنگی اجرا، پیگیری عملیات و گزارش میدان.",
    },
  },
  general: {
    label: "کار روزانه",
    homeLead: "وظایف شما، پیگیری‌ها و گزارش امروز.",
    showOrders: false,
    showCrm: true,
    homeBlocks: ["startWork", "todayTasks", "crmFollowups", "highPriority", "active", "delegated"],
    stt: {
      followHappened: "دقیقاً چه گفته شد و چه تصمیمی گرفته شد.",
      followRemaining: "قدم بعدی، مسئول، و شرط بستن این پیگیری.",
      customerNotes: "نکات پایدار درباره این پزشک یا کلینیک.",
      orderNotes: "شرایط تحویل، شماره پیش‌فاکتور، توضیحات.",
      daily: "کارهایی که امروز انجام داده‌اید را بگویید.",
    },
  },
};

const PEOPLE = {
  "sareh-sh": {
    family: "management",
    headline: "نمای مدیریت هلدینگ روژآوا",
    welcome: "سلام ساره. می‌توانی با صدا وضعیت تیم، پیگیری فروش و گزارش کلینیک را بپرسی یا ثبت کنی.",
    quick: [
      { label: "خلاصه تیم", icon: Users, prompt: "خلاصه وضعیت تیم و کارهای باز امروز را بده" },
      { label: "پیگیری فروش", icon: Clock3, prompt: "پیگیری‌های فروش و کلینیک امروز را بگو" },
      { label: "گزارش کلینیک", icon: Building2, prompt: "چطور گزارش یک کلینیک را آماده کنم؟" },
      { label: "وظایف با تأخیر", icon: AlertTriangle, prompt: "وظایف با تأخیر سازمان را نشان بده" },
    ],
  },
  "amirmasoud-j": {
    family: "marketing",
    headline: "لاین شاتو و بازاریابی",
    welcome: "سلام امیرمسعود. دستیار برای کمپین، دمو شاتو و هماهنگی تیم بازاریابی آماده است.",
    quick: [
      { label: "وظایف امروز", icon: Calendar, prompt: "وظایف امروز بازاریابی من را نشان بده" },
      { label: "لید و دمو", icon: Sparkles, prompt: "چطور درخواست دمو شاتو را ثبت کنم؟" },
      { label: "ارجاع‌ها", icon: ListTodo, prompt: "کارهایی که به تیم محول کرده‌ام را بگو" },
      { label: "خلاصه روز", icon: ListChecks, prompt: "خلاصه روز من را بده" },
    ],
  },
  "mohaddeseh-m": {
    family: "marketing",
    headline: "محتوا و بازاریابی شاتو",
    welcome: "سلام محدثه. می‌توانی وظایف محتوا، هماهنگی کمپین و یادداشت‌ها را با صدا ثبت کنی.",
    quick: [
      { label: "وظایف امروز", icon: Calendar, prompt: "وظایف امروز من را نشان بده" },
      { label: "اولویت بالا", icon: Zap, prompt: "وظایف اولویت بالای من را نشان بده" },
      { label: "خلاصه روز", icon: ListChecks, prompt: "خلاصه روز من را بده" },
      { label: "وظیفه جدید", icon: ListTodo, prompt: "یک وظیفه محتوا برای من ایجاد کن" },
    ],
  },
  "famiya-d": {
    family: "commerce",
    headline: "سفارش و تأمین کلینیک",
    welcome: "سلام فامیا. سفارش، پیش‌فاکتور و هماهنگی تأمین را می‌توانی با صدا ثبت کنی.",
    quick: [
      { label: "سفارش‌ها", icon: ClipboardList, prompt: "چطور یک سفارش دقیق از کاتالوگ ثبت کنم؟" },
      { label: "پیگیری تأمین", icon: Clock3, prompt: "پیگیری‌های امروز من را بگو" },
      { label: "وظایف امروز", icon: Calendar, prompt: "وظایف امروز من را نشان بده" },
      { label: "خلاصه روز", icon: ListChecks, prompt: "خلاصه روز من را بده" },
    ],
  },
  "masoomeh-h": {
    family: "administration",
    headline: "هماهنگی اداری",
    welcome: "سلام معصومه. هماهنگی جلسات، نامه‌ها و کارهای اداری را با صدا ثبت کن.",
    quick: [
      { label: "وظایف امروز", icon: Calendar, prompt: "وظایف امروز من را نشان بده" },
      { label: "ارجاع‌ها", icon: ListTodo, prompt: "کارهایی که باید پیگیری اداری کنم را بگو" },
      { label: "خلاصه روز", icon: ListChecks, prompt: "خلاصه روز من را بده" },
      { label: "وظیفه جدید", icon: Zap, prompt: "یک وظیفه هماهنگی برای من ایجاد کن" },
    ],
  },
  "negin-a": {
    family: "management",
    headline: "دفتر مدیرعامل",
    welcome: "سلام نگین. هماهنگی جلسات ساره، پیگیری‌ها و یادداشت‌های دفتر را با صدا بسپار.",
    quick: [
      { label: "وظایف امروز", icon: Calendar, prompt: "وظایف امروز من را نشان بده" },
      { label: "پیگیری‌ها", icon: Clock3, prompt: "پیگیری‌های باز من را بگو" },
      { label: "خلاصه روز", icon: ListChecks, prompt: "خلاصه روز من را بده" },
      { label: "وظیفه فوری", icon: Zap, prompt: "یک وظیفه فوری هماهنگی ایجاد کن" },
    ],
  },
  "mohammadreza-d": {
    family: "sales",
    headline: "فروش آیسر، اوستیو و فلوتکنو",
    welcome: "سلام محمدرضا. پیگیری پزشک، ثبت سفارش کاتالوگ و گزارش ویزیت را با صدا انجام بده.",
    quick: [
      { label: "پیگیری امروز", icon: Clock3, prompt: "پیگیری‌های فروش امروز من را بگو" },
      { label: "ثبت سفارش", icon: ClipboardList, prompt: "چطور سفارش ایمپلنت را دقیق ثبت کنم؟" },
      { label: "وظایف امروز", icon: Calendar, prompt: "وظایف امروز من را نشان بده" },
      { label: "خلاصه ویزیت", icon: ListChecks, prompt: "خلاصه روز فروش من را بده" },
    ],
  },
};

function familyFromUser(user) {
  const role = user?.role || "";
  const dept = String(user?.department || "").toLowerCase();
  const title = String(user?.job_title || "").toLowerCase();
  const extra = String(user?.additional_role || "").toLowerCase();
  const blob = `${dept} ${title} ${extra}`;
  if (role === "super_admin" || role === "admin") return "management";
  if (blob.includes("sales") || blob.includes("فروش") || blob.includes("implants")) return "sales";
  if (blob.includes("market") || blob.includes("شاتو") || blob.includes("content")) return "marketing";
  if (blob.includes("commerce") || blob.includes("تجارت") || blob.includes("بازرگانی")) return "commerce";
  if (blob.includes("administ") || blob.includes("اداری")) return "administration";
  if (blob.includes("financ") || blob.includes("مالی")) return "finance";
  if (blob.includes("human") || blob.includes("hr") || blob.includes("منابع")) return "hr";
  if (blob.includes("design") || blob.includes("graphic") || blob.includes("طراح")) return "design";
  if (blob.includes("tech") || blob.includes("program") || blob.includes("فنی")) return "technical";
  if (blob.includes("operat") || blob.includes("عملیات")) return "operations";
  if (blob.includes("management") || blob.includes("ceo") || blob.includes("مدیریت")) return "management";
  if (role === "manager") return "management";
  return "general";
}

function personSlug(user) {
  const link = String(user?.personal_link || "").toLowerCase().trim();
  if (link) return link;
  const email = String(user?.email || "").split("@")[0].toLowerCase();
  const map = {
    sareh: "sareh-sh",
    amirmasoud: "amirmasoud-j",
    "amir-masoud": "amirmasoud-j",
    mohaddeseh: "mohaddeseh-m",
    famiya: "famiya-d",
    masoomeh: "masoomeh-h",
    negin: "negin-a",
    mohammadreza: "mohammadreza-d",
  };
  return map[email] || email;
}

const DEFAULT_QUICK = [
  { label: "وظایف امروز", icon: Calendar, prompt: "وظایف امروز من را نشان بده" },
  { label: "وظایف با تأخیر", icon: AlertTriangle, prompt: "وظایف با تأخیر من را نشان بده" },
  { label: "خلاصه روز", icon: ListChecks, prompt: "خلاصه روز من را بده" },
  { label: "وظیفه فوری", icon: Zap, prompt: "یک وظیفه فوری جدید برای من ایجاد کن" },
];

export function getWorkspaceProfile(user) {
  if (!user) {
    const family = FAMILIES.general;
    return {
      family: "general",
      ...family,
      headline: family.label,
      welcome: "سلام. با دکمه میکروفون صحبت کنید تا متن دقیق در همان بخش نوشته شود.",
      quickActions: DEFAULT_QUICK,
      firstName: "",
    };
  }
  const slug = personSlug(user);
  const person = PEOPLE[slug];
  const familyId = person?.family || familyFromUser(user);
  const family = FAMILIES[familyId] || FAMILIES.general;
  const firstName = (user.full_name || "").trim().split(/\s+/)[0];
  return {
    family: familyId,
    slug,
    firstName,
    ...family,
    headline: person?.headline || family.label,
    welcome: person?.welcome || `سلام ${firstName || "همکار"}. بخش‌های کاری شما برای ${family.label} چیده شده؛ هر فیلد متنی میکروفون دارد.`,
    quickActions: person?.quick || DEFAULT_QUICK,
    jobTitle: user.job_title || "",
    department: user.department || "",
    fullName: user.full_name || "",
  };
}

function _personBlob(user) {
  return `${user?.full_name || ""} ${user?.email || ""} ${user?.personal_link || ""}`
    .replace(/\u200c/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLowerCase();
}

function isFamiyaDehghan(user) {
  const blob = _personBlob(user);
  return (blob.includes("فامیا") && blob.includes("دهقان")) || blob.includes("famia") || blob.includes("famiya-d");
}

function isSalesMember(user) {
  const work = `${user?.department || ""} ${user?.job_title || ""} ${user?.additional_role || ""}`
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLowerCase();
  const name = _personBlob(user);
  return (
    work.includes("فروش") ||
    work.includes("sales") ||
    work.includes("implants") ||
    (name.includes("محمدرضا") && name.includes("دهقان"))
  );
}

export function workspaceShowsOrders(user, isManager) {
  if (isManager) return true;
  if (isFamiyaDehghan(user) || isSalesMember(user)) return true;
  return Boolean(getWorkspaceProfile(user).showOrders);
}
