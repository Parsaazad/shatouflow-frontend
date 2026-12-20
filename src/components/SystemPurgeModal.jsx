import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { onlyPhoneDigits } from "@/lib/authValidation";
import {
  AlertTriangle, ShieldAlert, Loader2, X, ChevronLeft,
  User, Mail, Phone, Lock, CheckCircle2, Database, Users,
  Bell, MessageSquare, FileText, Activity, ScrollText, Folder
} from "lucide-react";

const CONFIRM_PHRASE = "حذف همه کاربران";

const COUNT_META = [
  { key: "employees", label: "حساب کارکنان", icon: Users, color: "text-red-600" },
  { key: "activity_logs", label: "لاگ فعالیت‌ها", icon: Activity, color: "text-orange-600" },
  { key: "notifications", label: "اعلان‌ها", icon: Bell, color: "text-amber-600" },
  { key: "pause_logs", label: "لاگ توقف‌ها", icon: ScrollText, color: "text-yellow-600" },
  { key: "conversations", label: "گفتگوها", icon: MessageSquare, color: "text-blue-600" },
  { key: "messages", label: "پیام‌ها", icon: MessageSquare, color: "text-indigo-600" },
  { key: "reports", label: "گزارش‌ها", icon: FileText, color: "text-purple-600" },
  { key: "weekly_summaries", label: "خلاصه هفتگی", icon: FileText, color: "text-pink-600" },
  { key: "audit_logs", label: "لاگ ممیزی", icon: ScrollText, color: "text-slate-600" },
  { key: "tasks_to_clean", label: "وظایف (پاک‌سازی ارجاع)", icon: Folder, color: "text-cyan-600" },
  { key: "folders_to_clean", label: "پوشه‌ها (پاک‌سازی ارجاع)", icon: Folder, color: "text-teal-600" },
];

export default function SystemPurgeModal({ open, onClose }) {
  const { user, logout } = useAuth();
  const [step, setStep] = useState(1);
  const [preflight, setPreflight] = useState(null);
  const [loadingPreflight, setLoadingPreflight] = useState(false);
  const [purging, setPurging] = useState(false);
  const [purgeResult, setPurgeResult] = useState(null);
  const [purgeError, setPurgeError] = useState(null);
  const [confirmText, setConfirmText] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [adminForm, setAdminForm] = useState({
    full_name: "", email: "", mobile: "", password: "", confirm_password: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const modalRef = useRef(null);

  useEffect(() => {
    if (open && !preflight) {
      fetchPreflight();
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      setStep(1);
      setPurgeResult(null);
      setPurgeError(null);
      setConfirmText("");
      setCurrentPassword("");
      setAdminForm({ full_name: "", email: "", mobile: "", password: "", confirm_password: "" });
      setFormErrors({});
    }
  }, [open]);

  const fetchPreflight = async () => {
    setLoadingPreflight(true);
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "purgePreflight",
        employee_id: session.employee_id,
      });
      setPreflight(res.data);
    } catch (e) {
      setPurgeError(e.message || "خطا در دریافت اطلاعات");
    }
    setLoadingPreflight(false);
  };

  const validateAdminForm = () => {
    const errors = {};
    if (!adminForm.full_name.trim()) errors.full_name = "نام و نام خانوادگی الزامی است.";
    else if (adminForm.full_name.trim().split(/\s+/).length < 2) errors.full_name = "نام و نام خانوادگی را کامل وارد کنید.";
    if (!adminForm.email.trim()) errors.email = "ایمیل الزامی است.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminForm.email.trim())) errors.email = "فرمت ایمیل صحیح نیست.";
    if (!adminForm.mobile.trim()) errors.mobile = "شماره همراه الزامی است.";
    else if (!/^09\d{9}$/.test(adminForm.mobile.replace(/[\s\-()]/g, "").replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0)))) errors.mobile = "شماره باید با 09 شروع شود و 11 رقم باشد.";
    if (!adminForm.password) errors.password = "رمز عبور الزامی است.";
    else if (adminForm.password.length < 8) errors.password = "رمز عبور باید حداقل 8 کاراکتر باشد.";
    else if (!/[a-z]/.test(adminForm.password) || !/[A-Z]/.test(adminForm.password) || !/\d/.test(adminForm.password) || !/[@#$%^&*!]/.test(adminForm.password)) errors.password = "رمز باید شامل حرف بزرگ، کوچک، عدد و نماد باشد.";
    if (adminForm.password !== adminForm.confirm_password) errors.confirm_password = "تکرار رمز با رمز اصلی یکسان نیست.";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePurge = async () => {
    setPurging(true);
    setPurgeError(null);
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "systemPurge",
        employee_id: session.employee_id,
        current_password: currentPassword,
        confirm_text: confirmText,
        bootstrap_full_name: adminForm.full_name,
        bootstrap_email: adminForm.email,
        bootstrap_mobile: adminForm.mobile,
        bootstrap_password: adminForm.password,
        bootstrap_confirm_password: adminForm.confirm_password,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setPurgeResult(res.data);
    } catch (e) {
      setPurgeError(e.message || "خطا در اجرای پاک‌سازی");
    }
    setPurging(false);
  };

  const handleDone = () => {
    localStorage.removeItem("shatouflow_session");
    onClose();
    window.location.href = "/login";
  };

  if (!open) return null;

  const canExecute = confirmText === CONFIRM_PHRASE && currentPassword.length > 0 && !purging;

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="purge-title">
      <div ref={modalRef} className="bg-card text-card-foreground rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto slide-up" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="sticky top-0 bg-card text-card-foreground z-10 flex items-center justify-between px-5 py-4 border-b border-border/60">
          <h2 id="purge-title" className="font-bold text-base flex items-center gap-2 text-destructive">
            <ShieldAlert className="w-5 h-5" />
            پاک‌سازی کامل سامانه
          </h2>
          {!purging && !purgeResult && (
            <button onClick={onClose} aria-label="بستن" className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5" aria-live="polite">
          {/* Step indicator */}
          {!purgeResult && !purging && (
            <div className="flex items-center gap-2 mb-4">
              {[1, 2, 3].map(s => (
                <div key={s} className={`flex-1 h-1.5 rounded-full transition-colors ${s <= step ? "bg-destructive" : "bg-muted"}`} />
              ))}
            </div>
          )}

          {/* Step 1: Warning + Preflight */}
          {step === 1 && !purgeResult && (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-destructive mb-1">هشدار پاک‌سازی کامل</p>
                    <p className="text-xs text-red-700 leading-relaxed">
                      این عملیات تمام حساب‌های کارکنان، حضورها، ثبت‌نام‌ها، گفتگوها و نشست‌های فعلی را حذف می‌کند و قابل بازگشت نیست.
                      حساب فعلی شما ({user?.full_name}) نیز حذف خواهد شد.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" /> رکوردهای قابل حذف:
                </p>
                {loadingPreflight ? (
                  <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                ) : preflight ? (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {COUNT_META.map(m => {
                      const val = preflight.counts[m.key] || 0;
                      return (
                        <div key={m.key} className="flex items-center justify-between bg-muted/40 rounded-lg px-3 py-2">
                          <div className="flex items-center gap-2">
                            <m.icon className={`w-3.5 h-3.5 ${m.color}`} />
                            <span className="text-xs">{m.label}</span>
                          </div>
                          <span className="text-xs font-bold tabular-nums">{val.toLocaleString("fa-IR")}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">خطا در دریافت اطلاعات</p>
                )}
              </div>

              <div className="flex gap-2">
                <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium text-sm btn-press">
                  انصراف
                </button>
                <button onClick={() => setStep(2)} disabled={!preflight} className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-bold text-sm btn-press disabled:opacity-50">
                  ادامه
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Bootstrap admin form */}
          {step === 2 && !purgeResult && (
            <div className="space-y-3">
              <div className="bg-brand-blue-50 rounded-2xl p-3 mb-1">
                <p className="text-xs text-brand-blue leading-relaxed">
                  پیش از پاک‌سازی، اطلاعات مدیر اولیه جدید را وارد کنید. پس از حذف کامل، فقط این حساب می‌تواند وارد شود.
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">نام و نام خانوادگی مدیر جدید</label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    value={adminForm.full_name}
                    onChange={e => setAdminForm({ ...adminForm, full_name: e.target.value })}
                    className="w-full bg-muted/50 rounded-xl pr-10 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30"
                    placeholder="مثلاً: محمد رضایی"
                  />
                </div>
                {formErrors.full_name && <p className="text-xs text-destructive mt-1">{formErrors.full_name}</p>}
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">ایمیل سازمانی</label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    value={adminForm.email}
                    onChange={e => setAdminForm({ ...adminForm, email: e.target.value })}
                    dir="ltr"
                    className="w-full bg-muted/50 rounded-xl pr-10 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30 text-right"
                    placeholder="admin@company.com"
                  />
                </div>
                {formErrors.email && <p className="text-xs text-destructive mt-1">{formErrors.email}</p>}
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">شماره همراه</label>
                <div className="relative">
                  <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={adminForm.mobile}
                    onChange={e => setAdminForm({ ...adminForm, mobile: onlyPhoneDigits(e.target.value) })}
                    dir="ltr"
                    className="w-full bg-muted/50 rounded-xl pr-10 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30 text-right"
                    placeholder="09123456789"
                  />
                </div>
                {formErrors.mobile && <p className="text-xs text-destructive mt-1">{formErrors.mobile}</p>}
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">رمز عبور امن</label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="password"
                    value={adminForm.password}
                    onChange={e => setAdminForm({ ...adminForm, password: e.target.value })}
                    dir="ltr"
                    className="w-full bg-muted/50 rounded-xl pr-10 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30 text-right"
                    placeholder="••••••••"
                  />
                </div>
                {formErrors.password && <p className="text-xs text-destructive mt-1">{formErrors.password}</p>}
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">تکرار رمز عبور</label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="password"
                    value={adminForm.confirm_password}
                    onChange={e => setAdminForm({ ...adminForm, confirm_password: e.target.value })}
                    dir="ltr"
                    className="w-full bg-muted/50 rounded-xl pr-10 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30 text-right"
                    placeholder="••••••••"
                  />
                </div>
                {formErrors.confirm_password && <p className="text-xs text-destructive mt-1">{formErrors.confirm_password}</p>}
              </div>

              <div className="flex gap-2 pt-1">
                <button onClick={() => setStep(1)} className="flex items-center gap-1 py-3 px-4 rounded-xl bg-muted text-muted-foreground font-medium text-sm btn-press">
                  <ChevronLeft className="w-4 h-4" /> بازگشت
                </button>
                <button
                  onClick={() => { if (validateAdminForm()) setStep(3); }}
                  className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-bold text-sm btn-press"
                >
                  ادامه
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Final confirmation */}
          {step === 3 && !purgeResult && !purging && (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                <p className="text-xs text-red-700 leading-relaxed">
                  برای اجرای نهایی، عبارت دقیق زیر را وارد کنید و سپس رمز عبور فعلی خود را برای تأیید امنیتی ارائه دهید.
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  عبارت تأیید (این متن را دقیق وارد کنید):
                </label>
                <div className="bg-muted/50 rounded-xl px-3 py-2 mb-2 text-center">
                  <span className="text-sm font-bold text-destructive" dir="rtl">{CONFIRM_PHRASE}</span>
                </div>
                <input
                  value={confirmText}
                  onChange={e => setConfirmText(e.target.value)}
                  className="w-full bg-card text-card-foreground border border-input rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-destructive/30 text-center"
                  placeholder="…"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">رمز عبور فعلی حساب شما</label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    dir="ltr"
                    className="w-full bg-muted/50 rounded-xl pr-10 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-destructive/30 text-right"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {purgeError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3" role="alert">
                  <p className="text-xs text-destructive">{purgeError}</p>
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => setStep(2)} className="flex items-center gap-1 py-3 px-4 rounded-xl bg-muted text-muted-foreground font-medium text-sm btn-press">
                  <ChevronLeft className="w-4 h-4" /> بازگشت
                </button>
                <button
                  onClick={handlePurge}
                  disabled={!canExecute}
                  aria-label="پاک‌سازی نهایی — این عملیات غیرقابل بازگشت است"
                  className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-bold text-sm btn-press disabled:opacity-40"
                >
                  پاک‌سازی نهایی
                </button>
              </div>
            </div>
          )}

          {/* Progress */}
          {purging && (
            <div className="py-8 text-center space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-destructive mx-auto" />
              <p className="text-sm font-medium">در حال پاک‌سازی سامانه…</p>
              <p className="text-xs text-muted-foreground">لطفاً صفحه را نبندید.</p>
            </div>
          )}

          {/* Success */}
          {purgeResult && (
            <div className="space-y-4 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <p className="font-bold text-base mb-1">پاک‌سازی با موفقیت انجام شد</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  سامانه آماده ثبت کارکنان جدید است. با حساب مدیر اولیه جدید وارد شوید.
                </p>
              </div>
              <div className="bg-muted/40 rounded-xl p-3 text-right">
                <p className="text-xs font-medium text-muted-foreground mb-2">خلاصه:</p>
                <div className="space-y-1">
                  {Object.entries(purgeResult.deleted || {}).map(([key, val]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{key}</span>
                      <span className="font-bold tabular-nums">{Number(val).toLocaleString("fa-IR")}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button onClick={handleDone} className="w-full py-3 rounded-xl bg-brand-orange text-white font-bold text-sm btn-press">
                ورود به عنوان مدیر جدید
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}