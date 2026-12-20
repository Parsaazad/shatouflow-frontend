import React, { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getRoleConfig, getInitials, formatPersianDateTime } from "@/lib/constants";
import { onlyPhoneDigits } from "@/lib/authValidation";
import { LogOut, User, Phone, Building2, Briefcase, Link as LinkIcon, History, Loader2, Copy, Check, Camera } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import AvatarCropDialog from "@/components/AvatarCropDialog";
import ReportGenerator from "@/components/reports/ReportGenerator";
import ReportHistory from "@/components/reports/ReportHistory";
import { publishAvatar, useLiveAvatar } from "@/lib/liveAvatars";

export default function Profile() {
  const { user, logout, checkUserAuth } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [photoSaving, setPhotoSaving] = useState(false);
  const [confirmRemovePhoto, setConfirmRemovePhoto] = useState(false);
  const photoInputRef = useRef(null);
  const [cropFile, setCropFile] = useState(null);
  const livePhoto = useLiveAvatar(user?.id, user?.avatar_url);
  const hasPhoto = Boolean(livePhoto);
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    department: user?.department || "",
    job_title: user?.job_title || "",
    phone: user?.phone || "",
    mobile: user?.mobile || "",
  });

  const resetForm = () => setForm({
    full_name: user?.full_name || "",
    department: user?.department || "",
    job_title: user?.job_title || "",
    phone: user?.phone || "",
    mobile: user?.mobile || "",
  });

  const role = getRoleConfig(user?.role);

  const { data: activities = [] } = useQuery({
    queryKey: ["activity", user?.id],
    queryFn: () => base44.entities.ActivityLog.filter({ user_id: user.id }, "-created_date", 20),
    enabled: !!user?.id,
  });

  const handleSave = async () => {
    if (!form.full_name.trim()) { setError("نام و نام خانوادگی نمی‌تواند خالی باشد"); return; }
    setSaving(true);
    setError("");
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "updateEmployee",
        employee_id: user.id,
        target_employee_id: user.id,
        data: { ...form, full_name: form.full_name.trim() },
      });
      if (res.data?.error) throw new Error(res.data.error);
      queryClient.invalidateQueries({ queryKey: ["user"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      window.location.reload();
    } catch (e) {
      console.error(e);
      setError("ذخیره تغییرات با خطا مواجه شد. دوباره تلاش کنید.");
      setSaving(false);
    }
  };

  const copyLink = () => {
    const link = `${window.location.origin}/u/${user?.personal_link || ""}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isPhotoFile = (file) => {
    const type = (file.type || "").toLowerCase();
    if (type.startsWith("video/")) return false;
    if (type && !type.startsWith("image/")) return false;
    if (/\.(mp4|m4v|mov|avi|mkv|webm|mpeg|mpg|3gp|wmv|flv|ogv|ts)$/i.test(file.name || "")) return false;
    return true;
  };

  const handlePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!isPhotoFile(file)) {
      setPhotoError("فقط عکس مجاز است");
      return;
    }
    setPhotoError("");
    setCropFile(file);
  };

  const handleCropConfirm = async (blob) => {
    setCropFile(null);
    setPhotoSaving(true);
    setPhotoError("");
    try {
      const file = new File([blob], "avatar.webp", { type: blob.type || "image/webp" });
      const employee = await base44.auth.uploadAvatar(file);
      publishAvatar(user.id, employee?.avatar_url || "");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      await checkUserAuth();
    } catch (e) {
      setPhotoError(e.message || "بارگذاری عکس ناموفق بود");
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleRemovePhoto = async () => {
    setConfirmRemovePhoto(false);
    setPhotoSaving(true);
    setPhotoError("");
    try {
      await base44.auth.deleteAvatar();
      publishAvatar(user.id, "");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      await checkUserAuth();
    } catch (e) {
      setPhotoError(e.message || "حذف عکس ناموفق بود");
    } finally {
      setPhotoSaving(false);
    }
  };

  return (
    <div className="py-4 sm:py-6">
      <div className="card-soft p-5 mb-4 text-center">
        <div className="relative w-20 h-20 mx-auto mb-3">
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            disabled={photoSaving}
            className="relative w-20 h-20 rounded-full btn-press"
            aria-label="انتخاب عکس پروفایل"
          >
            <Avatar key={hasPhoto ? livePhoto : "no-photo"} className="w-20 h-20 shadow-[0_8px_18px_hsl(var(--accent)/0.18)]">
              {hasPhoto ? <AvatarImage src={livePhoto} alt="" /> : null}
              <AvatarFallback className="bg-accent text-accent-foreground text-2xl font-bold">{getInitials(user?.full_name)}</AvatarFallback>
            </Avatar>
            {photoSaving && (
              <span className="absolute inset-0 rounded-full bg-background/60 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin" />
              </span>
            )}
            <span className="absolute bottom-0 start-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
              <Camera className="w-3.5 h-3.5" />
            </span>
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handlePhoto}
          />
        </div>
        {hasPhoto && (
          <button
            type="button"
            onClick={() => setConfirmRemovePhoto(true)}
            disabled={photoSaving}
            className="text-xs text-destructive font-medium mb-3 btn-press min-h-11 px-3"
          >
            حذف عکس
          </button>
        )}
        {photoError && <p className="text-xs text-error bg-error/10 rounded-xl px-3 py-2 mb-3">{photoError}</p>}
        <h1 className="text-xl font-bold">{user?.full_name}</h1>
        <p className="text-sm text-muted-foreground">{user?.email}</p>
        <div className="flex items-center justify-center gap-2 mt-2">
          <span className={`text-xs px-2.5 py-1 rounded-full bg-muted font-medium ${role.color}`}>{role.label}</span>
          {user?.department && <span className="text-xs px-2.5 py-1 rounded-full bg-brand-blue-50 text-brand-blue font-medium">{user.department}</span>}
        </div>
        {user?.job_title && <p className="text-sm text-muted-foreground mt-2">{user.job_title}</p>}
      </div>

      <div className="card-soft p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-sm">اطلاعات کاربری</h2>
          {!editing && <button onClick={() => setEditing(true)} className="text-xs text-brand-orange font-medium">ویرایش</button>}
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0"><User className="w-4 h-4 text-muted-foreground" /></div>
            {editing ? (
              <Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="نام و نام خانوادگی" className="rounded-xl flex-1" />
            ) : (
              <div><p className="text-[11px] text-muted-foreground">نام و نام خانوادگی</p><p className="text-sm font-medium">{user?.full_name || "—"}</p></div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0"><Briefcase className="w-4 h-4 text-muted-foreground" /></div>
            {editing ? (
              <Input value={form.job_title} onChange={e => setForm({ ...form, job_title: e.target.value })} placeholder="عنوان شغلی" className="rounded-xl flex-1" />
            ) : (
              <div><p className="text-[11px] text-muted-foreground">عنوان شغلی</p><p className="text-sm font-medium">{user?.job_title || "—"}</p></div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0"><Building2 className="w-4 h-4 text-muted-foreground" /></div>
            {editing ? (
              <Input value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} placeholder="دپارتمان" className="rounded-xl flex-1" />
            ) : (
              <div><p className="text-[11px] text-muted-foreground">دپارتمان</p><p className="text-sm font-medium">{user?.department || "—"}</p></div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0"><Phone className="w-4 h-4 text-muted-foreground" /></div>
            {editing ? (
              <Input type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={e => setForm({ ...form, phone: onlyPhoneDigits(e.target.value) })} placeholder="شماره تماس" className="rounded-xl flex-1" dir="ltr" />
            ) : (
              <div><p className="text-[11px] text-muted-foreground">شماره تماس</p><p className="text-sm font-medium" dir="ltr">{user?.phone || "—"}</p></div>
            )}
          </div>
        </div>
        {editing && error && (
          <p className="text-xs text-error bg-error/10 rounded-xl px-3 py-2 mt-3">{error}</p>
        )}
        {editing && (
          <div className="flex gap-2 mt-4">
            <Button variant="outline" onClick={() => { setEditing(false); setError(""); resetForm(); }} className="rounded-xl flex-1">انصراف</Button>
            <Button onClick={handleSave} disabled={saving} className="rounded-xl flex-1 bg-brand-orange hover:bg-brand-orange-dark">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "ذخیره"}
            </Button>
          </div>
        )}
      </div>

      {user?.personal_link && (
        <div className="card-soft p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <LinkIcon className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-bold text-sm">لینک شخصی</h2>
          </div>
          <div className="flex items-center gap-2 bg-muted/50 rounded-xl p-2.5">
            <span className="text-xs text-muted-foreground flex-1 truncate" dir="ltr">{window.location.origin}/u/{user.personal_link}</span>
            <button onClick={copyLink} className="text-brand-orange btn-press">
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      <div className="card-soft p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <History className="w-4 h-4 text-muted-foreground" />
          <h2 className="font-bold text-sm">فعالیت‌های اخیر</h2>
        </div>
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-3">فعالیتی ثبت نشده</p>
        ) : (
          <div className="space-y-2.5">
            {activities.slice(0, 10).map(a => (
              <div key={a.id} className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-orange mt-2 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{a.details}</p>
                  <p className="text-[10px] text-muted-foreground">{formatPersianDateTime(a.created_date)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {user?.role === "user" && (
        <>
          <ReportGenerator heading="تهیه گزارش من" />
          <ReportHistory />
        </>
      )}

      <button onClick={() => logout()} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-red-50 text-red-600 font-medium btn-press">
        <LogOut className="w-4 h-4" /> خروج از حساب
      </button>

      <ConfirmDialog
        open={confirmRemovePhoto}
        title="حذف عکس"
        message="عکس پروفایل حذف شود؟"
        confirmLabel="حذف"
        onConfirm={handleRemovePhoto}
        onCancel={() => setConfirmRemovePhoto(false)}
      />
      {cropFile && (
        <AvatarCropDialog
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onConfirm={handleCropConfirm}
        />
      )}
    </div>
  );
}