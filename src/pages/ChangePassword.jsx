import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Loader2, KeyRound, Eye, EyeOff } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import PasswordStrengthMeter from "@/components/PasswordStrengthMeter";
import { validatePassword, validateConfirmPassword, normalizePersianText, normalizeEmail, normalizeMobile, onlyPhoneDigits } from "@/lib/authValidation";

function otpDigits(value) {
  return normalizeMobile(onlyPhoneDigits(value)).replace(/\D/g, "").slice(0, 6);
}

export default function ChangePassword() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState({ new_password: false, confirm: false });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpHint, setOtpHint] = useState("");

  const personalData = useMemo(() => ({
    fullName: normalizePersianText(user?.full_name),
    email: normalizeEmail(user?.email),
    mobile: normalizeMobile(user?.mobile),
  }), [user]);

  const newPasswordError = touched.new_password ? validatePassword(newPassword, personalData) : null;
  const confirmError = touched.confirm ? validateConfirmPassword(confirmPassword, newPassword) : null;
  const isValid = validatePassword(newPassword, personalData).valid && validateConfirmPassword(confirmPassword, newPassword).valid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setTouched({ new_password: true, confirm: true });
    if (!isValid) return;
    if (!user?.id) {
      setError("نشست شما پایان یافته است. دوباره وارد شوید.");
      window.location.href = "/login";
      return;
    }
    setLoading(true);
    try {
      if (!otpSent) {
        const otpRes = await base44.functions.invoke("employeeAuth", {
          action: "requestChangePasswordOtp",
          employee_id: user.id,
          current_password: currentPassword,
        });
        if (otpRes.data?.error) throw new Error(otpRes.data.error);
        if (otpRes.data?.status === "skipped") {
          const res = await base44.functions.invoke("employeeAuth", {
            action: "changePassword",
            employee_id: user.id,
            current_password: currentPassword,
            new_password: newPassword,
          });
          if (res.data?.error) throw new Error(res.data.error);
          window.location.href = "/";
          return;
        }
        setOtpSent(true);
        setOtpHint(otpRes.data?.mobile_hint || "");
        return;
      }
      if (otpDigits(otpCode).length !== 6) {
        setError("کد تأیید باید ۶ رقم باشد.");
        return;
      }
      const res = await base44.functions.invoke("employeeAuth", {
        action: "changePassword",
        employee_id: user.id,
        current_password: currentPassword,
        new_password: newPassword,
        otp_code: otpDigits(otpCode),
      });
      if (res.data?.error) throw new Error(res.data.error);
      window.location.href = "/";
    } catch (err) {
      setError(err.message || "خطا در تغییر رمز");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon={KeyRound}
      title="تغییر رمز عبور"
      subtitle="برای امنیت حساب، رمز عبور جدید تعیین کنید"
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm" role="alert">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current">رمز عبور فعلی</Label>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="current"
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="pr-10 pl-10 h-12"
              dir="ltr"
              required
            />
            <button type="button" onClick={() => setShowCurrent((s) => !s)} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={showCurrent ? "پنهان کردن" : "نمایش"}>
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="new">رمز عبور جدید</Label>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="new"
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, new_password: true }))}
              className="pr-10 pl-10 h-12"
              dir="ltr"
              required
            />
            <button type="button" onClick={() => setShowNew((s) => !s)} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={showNew ? "پنهان کردن" : "نمایش"}>
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <div className="pt-2">
            <PasswordStrengthMeter password={newPassword} personalData={personalData} />
          </div>
          {newPasswordError && !newPasswordError.valid && (
            <p className="text-xs text-destructive mt-1" aria-live="polite">{newPasswordError.error}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">تکرار رمز عبور جدید</Label>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="confirm"
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
              className="pr-10 pl-10 h-12"
              dir="ltr"
              required
            />
            <button type="button" onClick={() => setShowConfirm((s) => !s)} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={showConfirm ? "پنهان کردن" : "نمایش"}>
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {confirmError && !confirmError.valid && (
            <p className="text-xs text-destructive mt-1" aria-live="polite">{confirmError.error}</p>
          )}
        </div>
        {otpSent ? (
          <div className="space-y-2">
            <Label htmlFor="otp">کد تأیید پیامک‌شده{otpHint ? ` به ${otpHint}` : ""}</Label>
            <div className="relative">
              <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                autoFocus
                maxLength={6}
                placeholder="000000"
                value={otpCode}
                onChange={(e) => { setOtpCode(otpDigits(e.target.value)); setError(""); }}
                className="pr-10 h-12 text-center text-2xl tracking-[0.5em] font-bold"
                dir="ltr"
                required
              />
            </div>
            <p className="text-xs text-muted-foreground">کد ۶ رقمی تا ۱۰ دقیقه معتبر است.</p>
          </div>
        ) : null}
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading || !isValid || (otpSent && otpDigits(otpCode).length !== 6)}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 ml-2 animate-spin" />
              {otpSent ? "در حال تغییر..." : "در حال ارسال کد..."}
            </>
          ) : otpSent ? (
            "تغییر رمز عبور"
          ) : (
            "ارسال کد تأیید"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}