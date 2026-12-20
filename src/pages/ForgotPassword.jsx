import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Phone, KeyRound, Lock, Loader2, ArrowLeft, AlertCircle, CheckCircle2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import PasswordStrengthMeter from "@/components/PasswordStrengthMeter";
import {
  validateMobile, validatePassword, validateConfirmPassword,
  normalizeMobile, onlyPhoneDigits,
} from "@/lib/authValidation";

function otpDigits(value) {
  return normalizeMobile(onlyPhoneDigits(value)).replace(/\D/g, "").slice(0, 6);
}

function FieldError({ error }) {
  return (
    <div className="min-h-[1.25rem] flex items-start gap-1 mt-1" aria-live="polite">
      {error && <p className="text-xs text-destructive fade-in">{error}</p>}
    </div>
  );
}

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [mobile, setMobile] = useState("");
  const [mobileTouched, setMobileTouched] = useState(false);

  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);

  const [form, setForm] = useState({ password: "", confirm_password: "" });
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [resendTimer, setResendTimer] = useState(0);

  const mobileValidation = validateMobile(mobile);
  const mobileError = mobileTouched && !mobileValidation.valid ? mobileValidation.error : "";

  const codeError = codeTouched && code.length !== 6 ? "کد تأیید باید ۶ رقم باشد." : "";

  const personalData = useMemo(() => ({
    fullName: "",
    email: "",
    mobile: mobileValidation.value || "",
  }), [mobileValidation.value]);

  const pwError = touched.password ? validatePassword(form.password, personalData) : null;
  const confirmError = touched.confirm_password ? validateConfirmPassword(form.confirm_password, form.password) : null;

  const isStep3Valid =
    validatePassword(form.password, personalData).valid &&
    validateConfirmPassword(form.confirm_password, form.password).valid;

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const handleSendCode = async (e) => {
    e.preventDefault();
    setMobileTouched(true);
    if (!mobileValidation.valid) return;
    setLoading(true);
    setError("");
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "requestPasswordReset",
        mobile: mobileValidation.value,
      });
      if (res.data?.error) {
        setError(res.data.error);
      } else {
        setStep(2);
        setResendTimer(60);
      }
    } catch (err) {
      setError(err?.response?.data?.error || err?.data?.error || "خطا در ارسال کد. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    setError("");
    try {
      await base44.functions.invoke("employeeAuth", {
        action: "requestPasswordReset",
        mobile: mobileValidation.value,
      });
      setResendTimer(60);
      setCode("");
    } catch (err) {
      setError(err?.response?.data?.error || err?.data?.error || "خطا در ارسال مجدد کد.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setCodeTouched(true);
    if (code.length !== 6) return;
    setStep(3);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setTouched({ password: true, confirm_password: true });
    if (!isStep3Valid) return;
    setLoading(true);
    setError("");
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "resetPasswordWithCode",
        mobile: mobileValidation.value,
        code,
        new_password: form.password,
        confirm_password: form.confirm_password,
      });
      if (res.data?.error) {
        setError(res.data.error);
      } else if (res.data?.employee?.id) {
        localStorage.setItem("shatouflow_session", JSON.stringify({ employee_id: res.data.employee.id }));
        setStep(4);
        setTimeout(() => { window.location.href = "/"; }, 1500);
        return;
      } else {
        setStep(4);
      }
    } catch (err) {
      setError(err?.response?.data?.error || err?.data?.error || "خطا در تغییر رمز عبور. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  // ===== Step 4: Success =====
  if (step === 4) {
    return (
      <AuthLayout
        icon={CheckCircle2}
        title="رمز عبور تغییر کرد"
        subtitle="رمز عبور جدید شما با موفقیت تنظیم شد"
      >
        <div className="text-center py-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-50 mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-500" />
          </div>
          <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
            رمز عبور شما با موفقیت تغییر کرد. در حال انتقال به پنل شما...
          </p>
          <div className="flex items-center justify-center gap-2 text-primary text-sm font-medium">
            <Loader2 className="w-4 h-4 animate-spin" />
            در حال ورود به سامانه
          </div>
        </div>
      </AuthLayout>
    );
  }

  // ===== Step 3: New Password =====
  if (step === 3) {
    return (
      <AuthLayout
        icon={Lock}
        title="رمز عبور جدید"
        subtitle="رمز عبور جدید خود را تعیین کنید"
        footer={
          <button onClick={() => setStep(2)} className="inline-flex items-center gap-1 text-primary hover:underline">
            <ArrowLeft className="w-3 h-3" /> بازگشت به کد تأیید
          </button>
        }
      >
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-start gap-2" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">رمز عبور جدید</Label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                autoFocus
                placeholder="رمز عبور امن خود را وارد کنید"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                onBlur={() => setTouched((p) => ({ ...p, password: true }))}
                className="pr-10 pl-10 h-12"
                dir="ltr"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="pt-2">
              <PasswordStrengthMeter password={form.password} personalData={personalData} />
            </div>
            <FieldError error={pwError && !pwError.valid ? pwError.error : ""} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm_password">تکرار رمز عبور</Label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input
                id="confirm_password"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="رمز عبور را دوباره وارد کنید"
                value={form.confirm_password}
                onChange={(e) => setForm((p) => ({ ...p, confirm_password: e.target.value }))}
                onBlur={() => setTouched((p) => ({ ...p, confirm_password: true }))}
                className="pr-10 pl-10 h-12"
                dir="ltr"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((s) => !s)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showConfirm ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <FieldError error={confirmError && !confirmError.valid ? confirmError.error : ""} />
          </div>

          <Button type="submit" className="w-full h-12 font-medium" disabled={loading || !isStep3Valid}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                در حال تغییر رمز...
              </>
            ) : (
              "تغییر رمز عبور"
            )}
          </Button>
        </form>
      </AuthLayout>
    );
  }

  // ===== Step 2: Enter Code =====
  if (step === 2) {
    return (
      <AuthLayout
        icon={KeyRound}
        title="کد تأیید"
        subtitle={`کد ۶ رقمی پیامک‌شده به ${mobileValidation.value} را وارد کنید`}
        footer={
          <button onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-primary hover:underline">
            <ArrowLeft className="w-3 h-3" /> تغییر شماره موبایل
          </button>
        }
      >
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-start gap-2" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        <form onSubmit={handleVerifyCode} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">کد تأیید</Label>
            <div className="relative">
              <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input
                id="code"
                type="text"
                inputMode="numeric"
                autoFocus
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => {
                  setCode(otpDigits(e.target.value));
                  setError("");
                }}
                onBlur={() => setCodeTouched(true)}
                className="pr-10 h-12 text-center text-2xl tracking-[0.5em] font-bold"
                dir="ltr"
                required
              />
            </div>
            <FieldError error={codeError} />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">کد را دریافت نکردید؟</span>
            {resendTimer > 0 ? (
              <span className="text-muted-foreground">ارسال مجدد در {resendTimer} ثانیه</span>
            ) : (
              <button
                type="button"
                onClick={handleResendCode}
                disabled={loading}
                className="text-primary font-medium hover:underline disabled:opacity-50"
              >
                ارسال مجدد کد
              </button>
            )}
          </div>

          <Button type="submit" className="w-full h-12 font-medium" disabled={loading || code.length !== 6}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                در حال بررسی...
              </>
            ) : (
              "تأیید کد"
            )}
          </Button>
        </form>
      </AuthLayout>
    );
  }

  // ===== Step 1: Enter Mobile =====
  return (
    <AuthLayout
      icon={Phone}
      title="فراموشی رمز عبور"
      subtitle="شماره موبایلی که با آن در سامانه ثبت‌نام کرده‌اید را وارد کنید"
      footer={
        <Link to="/login" className="text-primary font-medium hover:underline inline-flex items-center gap-1">
          <ArrowLeft className="w-3 h-3" /> بازگشت به ورود
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-start gap-2" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={handleSendCode} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="mobile">شماره موبایل</Label>
          <div className="relative">
            <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="mobile"
              type="tel"
              inputMode="numeric"
              autoFocus
              autoComplete="tel"
              placeholder="09123456789"
              value={mobile}
              onChange={(e) => { setMobile(normalizeMobile(onlyPhoneDigits(e.target.value)).replace(/\D/g, "").slice(0, 11)); setError(""); }}
              onBlur={() => setMobileTouched(true)}
              className="pr-10 h-12"
              dir="ltr"
              required
            />
          </div>
          <FieldError error={mobileError} />
        </div>
        <div className="bg-blue-50 text-blue-700 text-xs p-3 rounded-lg flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>اگر این شماره در سامانه ثبت شده باشد، کد ۶ رقمی پیامک می‌شود. این کد تا ۱۰ دقیقه معتبر است.</span>
        </div>
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading || !mobileValidation.valid}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 ml-2 animate-spin" />
              در حال ارسال کد...
            </>
          ) : (
            "ارسال کد بازیابی"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}