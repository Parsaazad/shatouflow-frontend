import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

const FIELD_LABELS = { city: "شهر", job_scope: "حیطه شغلی", job_title: "عنوان شغلی", department: "دپارتمان" };

export default function EditWorkInfoModal({ open, onClose, target, onSaved }) {
  const [form, setForm] = useState({ city: "", job_scope: "", job_title: "", department: "" });
  const [step, setStep] = useState("form"); // form | confirm | done
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && target) {
      setForm({
        city: target.city || "",
        job_scope: target.job_scope || "",
        job_title: target.job_title || "",
        department: target.department || "",
      });
      setStep("form");
      setError("");
    }
  }, [open, target]);

  const changes = Object.keys(form).filter(k => (form[k] || "") !== (target?.[k] || ""));

  const handleSave = async () => {
    setLoading(true);
    setError("");
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const data = {};
      changes.forEach(k => { data[k] = form[k].trim ? form[k].trim() : form[k]; });
      const res = await base44.functions.invoke("employeeAuth", {
        action: "updateEmployee",
        employee_id: session.employee_id,
        target_employee_id: target.id,
        data,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setStep("done");
      onSaved?.();
      setTimeout(() => onClose(), 900);
    } catch (e) {
      console.error(e);
      setError(e.message || "ذخیره تغییرات با خطا مواجه شد.");
      setStep("form");
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-2xl">
        {step === "done" ? (
          <div className="py-10 flex flex-col items-center gap-3 fade-in">
            <CheckCircle2 className="w-12 h-12 text-success" />
            <p className="font-bold">اطلاعات کاری به‌روزرسانی شد</p>
          </div>
        ) : step === "confirm" ? (
          <>
            <DialogHeader>
              <DialogTitle>تأیید تغییرات</DialogTitle>
            </DialogHeader>
            <div className="space-y-2 mt-2">
              {changes.map(k => (
                <div key={k} className="flex items-center justify-between text-sm bg-muted/40 rounded-xl px-3 py-2.5">
                  <span className="text-muted-foreground text-xs">{FIELD_LABELS[k]}</span>
                  <span className="font-medium">
                    <span className="text-muted-foreground line-through text-xs ml-2">{target?.[k] || "—"}</span>
                    {form[k] || "—"}
                  </span>
                </div>
              ))}
              <p className="text-[11px] text-muted-foreground pt-1">این تغییرات در گزارش ممیزی سیستم ثبت می‌شود.</p>
            </div>
            <DialogFooter className="mt-3 gap-2">
              <Button variant="outline" onClick={() => setStep("form")} disabled={loading} className="rounded-xl flex-1 h-12">بازگشت</Button>
              <Button onClick={handleSave} disabled={loading} className="rounded-xl flex-1 h-12 bg-brand-orange hover:bg-brand-orange-dark font-bold">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "تأیید و ذخیره"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>ویرایش اطلاعات کاری {target?.full_name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-2">
              <div>
                <Label className="mb-1.5 block text-sm">شهر</Label>
                <Input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="مثلاً تهران" className="rounded-xl h-12" />
              </div>
              <div>
                <Label className="mb-1.5 block text-sm">حیطه شغلی</Label>
                <Input value={form.job_scope} onChange={e => setForm({ ...form, job_scope: e.target.value })} placeholder="مثلاً تولید محتوا و سئو" className="rounded-xl h-12" />
              </div>
              <div>
                <Label className="mb-1.5 block text-sm">عنوان شغلی</Label>
                <Input value={form.job_title} onChange={e => setForm({ ...form, job_title: e.target.value })} className="rounded-xl h-12" />
              </div>
              <div>
                <Label className="mb-1.5 block text-sm">دپارتمان</Label>
                <Input value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} placeholder="مثلاً مارکتینگ" className="rounded-xl h-12" />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-sm text-error bg-error/10 rounded-xl p-3">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
            <DialogFooter className="mt-3 gap-2">
              <Button variant="outline" onClick={onClose} className="rounded-xl flex-1 h-12">انصراف</Button>
              <Button onClick={() => setStep("confirm")} disabled={changes.length === 0} className="rounded-xl flex-1 h-12 bg-brand-orange hover:bg-brand-orange-dark font-bold">
                ادامه
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}