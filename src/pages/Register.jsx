import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "@/components/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Mail, Lock, Phone, Loader2, Check, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import {
  REGISTRATION_DEPARTMENTS,
  getPasswordStrength,
  validateFullName,
  validateEmail,
  validateMobile,
  validateDepartment,
  validatePassword,
  validateConfirmPassword,
  onlyPhoneDigits,
} from "@/lib/authValidation";

const STRENGTH_TONE = [
  "bg-destructive",
  "bg-destructive",
  "bg-warning",
  "bg-primary",
  "bg-success",
];

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    mobile: "",
    department: "",
    password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [phase, setPhase] = useState("form");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const strength = getPasswordStrength(form.password, {
    fullName: form.full_name,
    email: form.email,
    mobile: form.mobile,
  });

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const name = validateFullName(form.full_name);
    if (!name.valid) return setError(name.error);
    const email = validateEmail(form.email);
    if (!email.valid) return setError(email.error);
    const mobile = validateMobile(form.mobile);
    if (!mobile.valid) return setError(mobile.error);
    const dept = validateDepartment(form.department);
    if (!dept.valid) return setError(dept.error);
    const pw = validatePassword(form.password, { fullName: name.value, email: email.value, mobile: mobile.value });
    if (!pw.valid) return setError(pw.error);
    const confirm = validateConfirmPassword(form.confirm_password, form.password);
    if (!confirm.valid) return setError(confirm.error);
    setLoading(true);
    try {
      const res = await register({
        full_name: name.value,
        email: email.value,
        mobile: mobile.value,
        department: dept.value,
        password: form.password,
        confirm_password: form.confirm_password,
      });
      setDone(res?.message || "ثبت‌نام دریافت شد و پس از تأیید مدیر فعال می‌شود.");
      setPhase("burst");
    } catch (err) {
      setError(err.message || "ثبت‌نام ناموفق بود.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (phase !== "burst") return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setPhase("waiting"), reduce ? 0 : 980);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase !== "form") {
    return (
      <AuthLayout
        icon={UserPlus}
        title={phase === "waiting" ? "در انتظار تأیید مدیر" : "ثبت شد"}
        subtitle={phase === "waiting" ? "حساب شما ساخته شد و تا تأیید مدیر فعال نمی‌شود." : "درخواست عضویت شما ثبت شد."}
      >
        <div className="flex flex-col items-center text-center py-2">
          <div className="relative mb-5 h-20 w-20">
            {phase === "burst" && <span className="absolute inset-0 rounded-full bg-primary/25 animate-ping" />}
            <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_24px_hsl(var(--primary)/0.28)]">
              <Check className="w-10 h-10" strokeWidth={2.4} />
            </span>
          </div>
          {phase === "waiting" && (
            <>
              <p className="text-sm text-muted-foreground leading-7">{done}</p>
              <Link to="/login" className="mt-6 inline-flex min-h-11 items-center justify-center w-full rounded-xl bg-primary text-primary-foreground">
                بازگشت به ورود
              </Link>
            </>
          )}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon={UserPlus}
      title="ثبت‌نام در شاتوفلو"
      subtitle="پس از ثبت، مدیر با دسترسی کامل باید حساب را تأیید کند."
      footer={
        <>
          حساب دارید؟{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">ورود</Link>
        </>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm" role="alert">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="full_name">نام و نام خانوادگی</Label>
          <Input id="full_name" placeholder="مثلاً سارا محمدی" value={form.full_name} onChange={(e) => setField("full_name", e.target.value)} className="h-12" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">ایمیل</Label>
          <div className="relative">
            <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="email" type="email" dir="ltr" autoComplete="email" placeholder="sara.mohammadi@shatouflow.ir" value={form.email} onChange={(e) => setField("email", e.target.value)} className="pr-10 h-12" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="mobile">موبایل</Label>
          <div className="relative">
            <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="mobile" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="09123456789" value={form.mobile} onChange={(e) => setField("mobile", onlyPhoneDigits(e.target.value))} className="pr-10 h-12" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="department">واحد سازمانی</Label>
          <select
            id="department"
            value={form.department}
            onChange={(e) => setField("department", e.target.value)}
            className="w-full h-12 rounded-xl bg-background shadow-inset px-3 text-sm outline-none"
            required
          >
            <option value="">مثلاً مارکتینگ</option>
            {REGISTRATION_DEPARTMENTS.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">رمز عبور</Label>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Sara#1405a" value={form.password} onChange={(e) => setField("password", e.target.value)} className="pr-10 pl-10 h-12" dir="ltr" required />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {form.password && (
            <div className="rounded-xl bg-muted/50 px-3 py-2.5 space-y-2" aria-live="polite">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-muted-foreground">سطح رمز</span>
                <span className="text-xs font-semibold">{strength.label}</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[0, 1, 2, 3, 4].map((step) => (
                  <span key={step} className={`h-1.5 rounded-full ${step <= strength.score ? STRENGTH_TONE[strength.score] : "bg-border"}`} />
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm_password">تکرار رمز</Label>
          <div className="relative">
            <Input id="confirm_password" type={showConfirm ? "text" : "password"} autoComplete="new-password" placeholder="Sara#1405a" value={form.confirm_password} onChange={(e) => setField("confirm_password", e.target.value)} className="pl-10 h-12" dir="ltr" required />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showConfirm ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? <><Loader2 className="w-4 h-4 ml-2 animate-spin" />در حال ثبت...</> : "ثبت‌نام"}
        </Button>
      </form>
    </AuthLayout>
  );
}
