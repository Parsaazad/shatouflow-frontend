const COMMON_PASSWORDS = [
  "password", "12345678", "qwerty123", "abc12345", "password1",
  "123456789", "11111111", "00000000", "iloveyou1", "admin123",
];

export const REGISTRATION_DEPARTMENTS = [
  { value: "مدیریت", label: "مدیریت" },
  { value: "مالی", label: "مالی" },
  { value: "مارکتینگ", label: "مارکتینگ" },
  { value: "بازاریابی", label: "بازاریابی" },
  { value: "انبار", label: "انبار" },
  { value: "شاتو", label: "شاتو" },
  { value: "سایر", label: "سایر" },
];

export function normalizePersianText(str) {
  if (!str) return "";
  return str
    .replace(/\u064A/g, "\u06CC")
    .replace(/\u0643/g, "\u06A9")
    .trim()
    .replace(/\s+/g, " ");
}

export function normalizeEmail(email) {
  if (!email) return "";
  return email.toLowerCase().trim();
}

export function onlyPhoneDigits(value) {
  return String(value || "").replace(/[^\d\u06F0-\u06F9\u0660-\u0669]/g, "");
}

export function normalizeMobile(mobile) {
  if (!mobile) return "";
  return mobile
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\s\-()]/g, "");
}

const PERSIAN_NAME_REGEX = /^[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC\u0629\u06C0\u06D5\u200C\s]+$/;

export function validateFullName(name) {
  const normalized = normalizePersianText(name);
  if (!normalized) return { valid: false, error: "لطفاً نام و نام خانوادگی خود را وارد کنید." };
  if (!PERSIAN_NAME_REGEX.test(normalized)) {
    return { valid: false, error: "نام و نام خانوادگی باید فقط با حروف فارسی نوشته شود." };
  }
  const parts = normalized.split(/\s+/).filter((p) => p.length > 0);
  if (parts.length < 2) {
    return { valid: false, error: "لطفاً نام و نام خانوادگی را کامل وارد کنید." };
  }
  return { valid: true, value: normalized };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return { valid: false, error: "لطفاً ایمیل خود را وارد کنید." };
  if (!EMAIL_REGEX.test(normalized)) {
    return { valid: false, error: "فرمت ایمیل واردشده صحیح نیست." };
  }
  return { valid: true, value: normalized };
}

export function validateMobile(mobile) {
  const normalized = normalizeMobile(mobile);
  if (!normalized) return { valid: false, error: "لطفاً شماره تلفن همراه خود را وارد کنید." };
  if (!/^09\d{9}$/.test(normalized)) {
    return { valid: false, error: "شماره تلفن باید با 09 شروع شود و دقیقاً 11 رقم داشته باشد." };
  }
  return { valid: true, value: normalized };
}

export function validateDepartment(dept) {
  if (!dept) return { valid: false, error: "لطفاً واحد سازمانی خود را انتخاب کنید." };
  if (!REGISTRATION_DEPARTMENTS.some((d) => d.value === dept)) {
    return { valid: false, error: "واحد سازمانی انتخاب‌شده معتبر نیست." };
  }
  return { valid: true, value: dept };
}

export function getPasswordChecks(password, personalData = {}) {
  const checks = {
    length: password.length >= 8,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[@#$%^&*!]/.test(password),
    noSpace: password.length > 0 && !/\s/.test(password),
    noPersonalData: true,
    notCommon: true,
  };

  const { fullName, email, mobile } = personalData;
  const lowerPw = password.toLowerCase();

  if (fullName) {
    const nameParts = fullName.toLowerCase().split(/\s+/).filter((p) => p.length >= 3);
    if (nameParts.some((p) => lowerPw.includes(p))) {
      checks.noPersonalData = false;
    }
  }
  if (email) {
    const localPart = email.split("@")[0].toLowerCase();
    if (localPart.length >= 3 && lowerPw.includes(localPart)) {
      checks.noPersonalData = false;
    }
  }
  if (mobile) {
    const digits = mobile.replace(/\D/g, "");
    if (digits.length >= 4 && password.includes(digits.substring(0, 4))) {
      checks.noPersonalData = false;
    }
  }
  if (COMMON_PASSWORDS.includes(lowerPw)) {
    checks.notCommon = false;
  }

  return checks;
}

export function getPasswordStrength(password, personalData = {}) {
  if (!password) return { score: 0, label: "", checks: getPasswordChecks("", personalData) };

  const checks = getPasswordChecks(password, personalData);
  const metCount = [checks.length, checks.lowercase, checks.uppercase, checks.number, checks.special].filter(
    Boolean
  ).length;

  let score;
  if (metCount <= 1) score = 0;
  else if (metCount === 2) score = 1;
  else if (metCount === 3) score = 2;
  else if (metCount === 4) score = 3;
  else {
    score = password.length >= 12 && checks.noPersonalData && checks.notCommon ? 4 : 3;
  }

  if (!checks.noPersonalData || !checks.notCommon || !checks.noSpace) {
    score = Math.min(score, 1);
  }

  const labels = ["خیلی ضعیف", "ضعیف", "متوسط", "خوب", "خیلی خوب"];
  return { score, label: labels[score], checks };
}

export function validatePassword(password, personalData = {}) {
  const checks = getPasswordChecks(password, personalData);

  if (!password) return { valid: false, error: "لطفاً رمز عبور خود را وارد کنید." };
  if (!checks.length) return { valid: false, error: "رمز عبور باید حداقل 8 کاراکتر داشته باشد." };
  if (!checks.lowercase) return { valid: false, error: "رمز عبور باید حداقل یک حرف کوچک انگلیسی داشته باشد." };
  if (!checks.uppercase) return { valid: false, error: "رمز عبور باید حداقل یک حرف بزرگ انگلیسی داشته باشد." };
  if (!checks.number) return { valid: false, error: "رمز عبور باید حداقل یک عدد داشته باشد." };
  if (!checks.special) return { valid: false, error: "رمز عبور باید حداقل یک نماد ویژه مانند @ یا # داشته باشد." };
  if (!checks.noSpace) return { valid: false, error: "رمز عبور نباید شامل فاصله باشد." };
  if (!checks.noPersonalData) return { valid: false, error: "رمز عبور نباید شامل نام، ایمیل یا شماره تلفن شما باشد." };
  if (!checks.notCommon) return { valid: false, error: "این رمز عبور بسیار رایج و ضعیف است." };

  const { score } = getPasswordStrength(password, personalData);
  if (score < 3) return { valid: false, error: "برای ثبت‌نام، رمز عبور باید حداقل در سطح «خوب» باشد." };

  return { valid: true, value: password };
}

export function validateConfirmPassword(confirmPassword, password) {
  if (!confirmPassword) return { valid: false, error: "لطفاً تکرار رمز عبور را وارد کنید." };
  if (confirmPassword !== password) return { valid: false, error: "تکرار رمز عبور با رمز اصلی یکسان نیست." };
  return { valid: true, value: confirmPassword };
}