import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import {
  AlertTriangle, ShieldAlert, Loader2, X, ChevronLeft,
  Lock, CheckCircle2, Users, UserCheck, UserX, Database,
  AlertCircle,
} from "lucide-react";

const CONFIRM_PHRASE = "حذف همه کاربران به‌جز سه کاربر منتخب";
const PRESERVE_NAMES = ["امیرمسعود جوزدانی", "پارسا آزاد", "ساره شکاری"];

export default function TargetedCleanupModal({ open, onClose }) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [preflight, setPreflight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [confirmText, setConfirmText] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");

  useEffect(() => {
    if (open) {
      setStep(1);
      setResult(null);
      setError(null);
      setConfirmText("");
      setCurrentPassword("");
      fetchPreflight();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const fetchPreflight = async () => {
    setLoading(true);
    setError(null);
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "targetedCleanupPreflight",
        employee_id: session.employee_id,
        preserve_names: PRESERVE_NAMES,
      });
      setPreflight(res.data);
    } catch (e) {
      setError(e.message || "خطا در دریافت اطلاعات");
    }
    setLoading(false);
  };

  const handleExecute = async () => {
    setExecuting(true);
    setError(null);
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "targetedCleanup",
        employee_id: session.employee_id,
        current_password: currentPassword,
        confirm_text: confirmText,
        preserve_names: PRESERVE_NAMES,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setResult(res.data);
    } catch (e) {
      setError(e.message || "خطا در اجرای عملیات");
    }
    setExecuting(false);
  };

  const handleDone = () => {
    onClose();
    window.location.reload();
  };

  if (!open) return null;

  const canExecute = confirmText === CONFIRM_PHRASE && currentPassword.length > 0 && !executing && preflight?.can_execute;

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="cleanup-title">
      <div className="bg-card text-card-foreground rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto slide-up" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="sticky top-0 bg-card text-card-foreground z-10 flex items-center justify-between px-5 py-4 border-b border-border/60">
          <h2 id="cleanup-title" className="font-bold text-base flex items-center gap-2 text-destructive">
            <ShieldAlert className="w-5 h-5" />
            بازطراحی مدیریت کاربران
          </h2>
          {!executing && !result && (
            <button onClick={onClose} aria-label="بستن" className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5" aria-live="polite">
          {/* Step indicator */}
          {!result && !executing && (
            <div className="flex items-center gap-2 mb-4">
              {[1, 2, 3].map(s => (
                <div key={s} className={`flex-1 h-1.5 rounded-full transition-colors ${s <= step ? "bg-destructive" : "bg-muted"}`} />
              ))}
            </div>
          )}

          {/* Step 1: Preflight — preserved vs deleted */}
          {step === 1 && !result && (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-destructive mb-1">حذف کنترل‌شده کاربران</p>
                    <p className="text-xs text-red-700 leading-relaxed">
                      تمام کاربران به‌جز سه حساب منتخب حذف می‌شوند. حساب‌های حفظ‌شده، نقش‌ها و داده‌های آن‌ها دست‌نخورده باقی می‌مانند.
                    </p>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
              ) : preflight ? (
                <>
                  {/* Ambiguity / Not Found errors */}
                  {preflight.ambiguous.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3" role="alert">
                      <p className="text-xs font-medium text-amber-800 mb-1 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4" /> حساب مبهم یافت شد
                      </p>
                      {preflight.ambiguous.map((a, i) => (
                        <div key={i} className="text-[11px] text-amber-700 mt-1">
                          «{a.name}» — {a.matches.length.toLocaleString("fa-IR")} حساب با این نام وجود دارد. لطفاً پیش از ادامه، حساب‌های تکراری را ادغام یا حذف کنید.
                        </div>
                      ))}
                    </div>
                  )}

                  {preflight.not_found.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3" role="alert">
                      <p className="text-xs font-medium text-amber-800">
                        کاربران زیر یافت نشدند: {preflight.not_found.join("، ")}
                      </p>
                    </div>
                  )}

                  {/* Preserved users */}
                  <div>
                    <p className="text-xs font-medium text-green-700 mb-2 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" /> کاربران حفظ‌شده ({preflight.resolved.length.toLocaleString("fa-IR")})
                    </p>
                    <div className="space-y-1.5">
                      {preflight.resolved.map(u => (
                        <div key={u.id} className="flex items-center justify-between bg-green-50 rounded-lg px-3 py-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                            <span className="text-xs font-medium truncate">{u.full_name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] text-muted-foreground truncate max-w-[120px]" dir="ltr">{u.email}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${u.role === 'super_admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                              {u.role === 'super_admin' ? 'مدیر ارشد' : u.role === 'admin' ? 'مدیر کل' : u.role === 'manager' ? 'مدیر' : 'کارمند'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    {!preflight.has_super_admin && (
                      <p className="text-[11px] text-amber-700 mt-2 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> هیچ‌یک از کاربران حفظ‌شده نقش مدیر ارشد ندارند. عملیات قابل اجرا نیست.
                      </p>
                    )}
                  </div>

                  {/* Users to delete */}
                  {preflight.to_delete.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-red-700 mb-2 flex items-center gap-1.5">
                        <UserX className="w-3.5 h-3.5" /> کاربران قابل حذف ({preflight.to_delete.length.toLocaleString("fa-IR")})
                      </p>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {preflight.to_delete.map(u => (
                          <div key={u.id} className="flex items-center justify-between bg-red-50 rounded-lg px-3 py-1.5">
                            <span className="text-xs truncate">{u.full_name}</span>
                            <span className="text-[10px] text-muted-foreground shrink-0" dir="ltr">{u.email}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Related data counts */}
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5" /> داده‌های وابسته قابل پاک‌سازی:
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.entries(preflight.related_counts || {}).map(([key, val]) => (
                        <div key={key} className="flex items-center justify-between bg-muted/40 rounded-lg px-2.5 py-1.5">
                          <span className="text-[10px] text-muted-foreground">{key}</span>
                          <span className="text-xs font-bold tabular-nums">{Number(val).toLocaleString("fa-IR")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">خطا در دریافت اطلاعات</p>
              )}

              <div className="flex gap-2">
                <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium text-sm btn-press">
                  انصراف
                </button>
                <button onClick={() => setStep(2)} disabled={!preflight?.can_execute} className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-bold text-sm btn-press disabled:opacity-50">
                  ادامه
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Review preserved users */}
          {step === 2 && !result && (
            <div className="space-y-4">
              <div className="bg-brand-blue-50 rounded-2xl p-3">
                <p className="text-xs text-brand-blue leading-relaxed">
                  لطفاً صحت سه کاربر حفظ‌شده را تأیید کنید. پس از ادامه، رمز عبور و عبارت تأیید نهایی درخواست می‌شود.
                </p>
              </div>

              <div className="space-y-2">
                {preflight?.resolved.map(u => (
                  <div key={u.id} className="card-soft p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold">{u.full_name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${u.role === 'super_admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {u.role === 'super_admin' ? 'مدیر ارشد' : u.role === 'admin' ? 'مدیر کل' : u.role === 'manager' ? 'مدیر' : 'کارمند'}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground space-y-0.5">
                      <p dir="ltr" className="text-right">ایمیل: {u.email}</p>
                      <p dir="ltr" className="text-right">شناسه: {u.id}</p>
                      {u.department && <p>واحد: {u.department}</p>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button onClick={() => setStep(1)} className="flex items-center gap-1 py-3 px-4 rounded-xl bg-muted text-muted-foreground font-medium text-sm btn-press">
                  <ChevronLeft className="w-4 h-4" /> بازگشت
                </button>
                <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-bold text-sm btn-press">
                  تأیید و ادامه
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Final confirmation */}
          {step === 3 && !result && !executing && (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                <p className="text-xs text-red-700 leading-relaxed">
                  برای اجرای نهایی، عبارت دقیق زیر را وارد کنید و سپس رمز عبور فعلی خود را برای تأیید امنیتی ارائه دهید.
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">عبارت تأیید:</label>
                <div className="bg-muted/50 rounded-xl px-3 py-2 mb-2 text-center">
                  <span className="text-sm font-bold text-destructive">{CONFIRM_PHRASE}</span>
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

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3" role="alert">
                  <p className="text-xs text-destructive">{error}</p>
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => setStep(2)} className="flex items-center gap-1 py-3 px-4 rounded-xl bg-muted text-muted-foreground font-medium text-sm btn-press">
                  <ChevronLeft className="w-4 h-4" /> بازگشت
                </button>
                <button
                  onClick={handleExecute}
                  disabled={!canExecute}
                  aria-label="حذف نهایی کاربران — غیرقابل بازگشت"
                  className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-bold text-sm btn-press disabled:opacity-40"
                >
                  حذف نهایی کاربران
                </button>
              </div>
            </div>
          )}

          {/* Executing */}
          {executing && (
            <div className="py-8 text-center space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-destructive mx-auto" />
              <p className="text-sm font-medium">در حال پاک‌سازی کاربران…</p>
              <p className="text-xs text-muted-foreground">لطفاً صفحه را نبندید.</p>
            </div>
          )}

          {/* Success */}
          {result && (
            <div className="space-y-4 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <p className="font-bold text-base mb-1">عملیات با موفقیت انجام شد</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  کاربران غیرمنتخب و داده‌های وابسته به آن‌ها حذف شدند. سه حساب حفظ‌شده دست‌نخورده باقی مانده‌اند.
                </p>
              </div>
              <div className="bg-muted/40 rounded-xl p-3 text-right">
                <p className="text-xs font-medium text-muted-foreground mb-2">خلاصه:</p>
                <div className="space-y-1">
                  {Object.entries(result.deleted || {}).map(([key, val]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{key}</span>
                      <span className="font-bold tabular-nums">{Number(val).toLocaleString("fa-IR")}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button onClick={handleDone} className="w-full py-3 rounded-xl bg-brand-orange text-white font-bold text-sm btn-press">
                تمام
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}