import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { DEPARTMENTS, TASK_TYPES, PRIORITIES } from "@/lib/constants";
import { base44 } from "@/api/base44Client";
import { Loader2, CheckCircle2, Sparkles, Pencil, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PersianDatePicker from "@/components/PersianDatePicker";
import { queryClientInstance } from "@/lib/query-client";

const labelFor = (arr, val) => arr.find(x => x.value === val)?.label || val || "—";
const formatDate = (d) => d ? new Date(d).toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function InlineTaskCard({ initialData, users, currentUser, onConfirmed, onDismiss }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("pending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: initialData?.title || "",
    description: initialData?.description || "",
    assigned_to_id: initialData?.assigned_to_id || "",
    assigned_to_name: initialData?.assigned_to_name || "",
    department: initialData?.department || currentUser?.department || "",
    task_type: initialData?.task_type || "",
    priority: initialData?.priority || "Medium",
    deadline: (() => {
      if (!initialData?.deadline) return "";
      const d = new Date(initialData.deadline);
      return isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 16);
    })(),
    estimated_time: initialData?.estimated_time ? String(Math.round(initialData.estimated_time / 60)) : ""
  });

  const canAssign = true;
  const assignedUser = users.find(u => u.id === form.assigned_to_id);

  const handleConfirm = async () => {
    if (!form.title.trim()) { setError("عنوان وظیفه الزامی است"); return; }
    setLoading(true);
    setError("");
    try {
      const data = {
        title: form.title,
        description: form.description,
        assigned_to_id: form.assigned_to_id,
        assigned_to_name: assignedUser?.full_name || form.assigned_to_name || currentUser.full_name,
        department: form.department,
        task_type: form.task_type,
        priority: form.priority,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        estimated_time: form.estimated_time ? parseFloat(form.estimated_time) * 60 : 0,
        creator_id: currentUser.id,
        creator_name: currentUser.full_name,
      };
      await base44.entities.Task.create(data);
      queryClientInstance.invalidateQueries({ queryKey: ["tasks"] });
      queryClientInstance.invalidateQueries({ queryKey: ["activeTask"] });
      if (form.assigned_to_id && form.assigned_to_id !== currentUser.id) {
        try {
          await base44.entities.Notification.create({
            user_id: form.assigned_to_id,
            title: "وظیفه جدید",
            message: `${currentUser.full_name} وظیفه «${form.title}» را به شما محول کرد`,
            type: "assignment",
            is_urgent: form.priority === "Urgent" || form.priority === "Critical",
            link: "/tasks"
          });
        } catch {}
      }
      setMode("confirmed");
      onConfirmed?.(data);
    } catch (e) {
      setError(e.message || "خطا در ایجاد وظیفه");
    }
    setLoading(false);
  };

  if (mode === "confirmed") {
    return (
      <div className="bg-card text-card-foreground rounded-2xl border border-green-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 bg-green-50 px-4 py-2.5">
          <CheckCircle2 className="w-5 h-5 text-green-500" />
          <span className="text-sm font-medium text-green-700">وظیفه با موفقیت ایجاد شد! 🎉</span>
        </div>
        <div className="min-w-0 space-y-2 px-4 py-3">
          <div className="min-w-0">
            <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground">عنوان</span>
            <div className="text-base font-semibold leading-6 [overflow-wrap:anywhere]">{form.title}</div>
          </div>
          {assignedUser && (
            <div className="min-w-0">
              <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground">مسئول</span>
              <div className="text-base font-medium leading-6 [overflow-wrap:anywhere]">{assignedUser.full_name}</div>
            </div>
          )}
          <button onClick={() => navigate("/tasks")} className="text-xs text-brand-orange font-medium mt-1">
            مشاهده در بخش وظایف ←
          </button>
        </div>
      </div>
    );
  }

  if (mode === "pending") {
    const rows = [
      { label: "عنوان", value: form.title || "—" },
      { label: "مسئول", value: assignedUser?.full_name || form.assigned_to_name || "خودم" },
      { label: "دپارتمان", value: labelFor(DEPARTMENTS, form.department) },
      { label: "نوع", value: labelFor(TASK_TYPES, form.task_type) },
      { label: "اولویت", value: labelFor(PRIORITIES, form.priority) },
      { label: "ددلاین", value: formatDate(form.deadline) },
      { label: "زمان تخمینی", value: form.estimated_time ? `${form.estimated_time} دقیقه` : "—" },
    ];
    return (
      <div className="bg-card text-card-foreground rounded-2xl border border-border/60 shadow-sm overflow-hidden w-full min-w-0 max-w-full">
        <div className="flex items-center gap-2 bg-brand-blue-50 px-4 py-2.5">
          <Sparkles className="w-4 h-4 text-brand-orange" />
          <span className="text-sm font-medium text-brand-blue">خلاصه وظیفه</span>
        </div>
        <div className="min-w-0 space-y-2 px-4 py-3">
          {rows.map((r, i) => (
            r.label === "عنوان" || r.label === "مسئول" ? (
              <div key={i} className="min-w-0">
                <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground">{r.label}</span>
                <span className="block text-base font-semibold leading-6 [overflow-wrap:anywhere]">{r.value}</span>
              </div>
            ) : (
              <div key={i} className="flex items-center justify-between gap-3 text-sm">
                <span className="shrink-0 text-muted-foreground">{r.label}</span>
                <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{r.value}</span>
              </div>
            )
          ))}
        </div>
        {error && <div className="px-4 pb-2 text-xs text-red-500">{error}</div>}
        <div className="flex gap-2 px-4 pb-3 pt-1">
          <button onClick={onDismiss} className="flex-1 text-xs font-medium border border-border rounded-xl py-2 hover:bg-muted/50 transition-colors">
            انصراف
          </button>
          <button onClick={() => setMode("editing")} className="flex-1 text-xs font-medium border border-border rounded-xl py-2 hover:bg-muted/50 transition-colors flex items-center justify-center gap-1">
            <Pencil className="w-3 h-3" /> ویرایش
          </button>
          <button onClick={handleConfirm} disabled={loading} className="flex-1 text-xs font-medium bg-brand-orange text-white rounded-xl py-2 hover:bg-brand-orange-dark transition-colors btn-press disabled:opacity-50">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "تأیید و ثبت"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card text-card-foreground rounded-2xl border border-border/60 shadow-sm overflow-hidden w-full min-w-0 max-w-full">
      <div className="flex items-center justify-between bg-brand-blue-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Pencil className="w-4 h-4 text-brand-blue" />
          <span className="text-sm font-medium text-brand-blue">ویرایش وظیفه</span>
        </div>
        <button onClick={() => setMode("pending")} className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="px-4 py-3 space-y-3">
        <div>
          <Label className="mb-1 block text-xs">عنوان *</Label>
          <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="عنوان..." className="rounded-xl" />
        </div>
        <div>
          <Label className="mb-1 block text-xs">توضیحات</Label>
          <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} className="rounded-xl" />
        </div>
        {canAssign && (
          <div>
            <Label className="mb-1 block text-xs">مسئول</Label>
            <Select value={form.assigned_to_id} onValueChange={v => setForm({ ...form, assigned_to_id: v })}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="انتخاب..." /></SelectTrigger>
              <SelectContent>
                {users.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="mb-1 block text-xs">دپارتمان</Label>
            <Select value={form.department} onValueChange={v => setForm({ ...form, department: v })}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="..." /></SelectTrigger>
              <SelectContent>{DEPARTMENTS.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block text-xs">نوع</Label>
            <Select value={form.task_type} onValueChange={v => setForm({ ...form, task_type: v })}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="..." /></SelectTrigger>
              <SelectContent>{TASK_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="mb-1 block text-xs">اولویت</Label>
            <Select value={form.priority} onValueChange={v => setForm({ ...form, priority: v })}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block text-xs">زمان (دقیقه)</Label>
            <Input type="number" value={form.estimated_time} onChange={e => setForm({ ...form, estimated_time: e.target.value })} placeholder="۶۰" className="rounded-xl" />
          </div>
        </div>
        <div>
          <Label className="mb-1 block text-xs">ددلاین</Label>
          <PersianDatePicker value={form.deadline} onChange={v => setForm({ ...form, deadline: v })} />
        </div>
        {error && <div className="text-xs text-red-500">{error}</div>}
        <div className="flex gap-2 pt-1">
          <button onClick={() => setMode("pending")} className="flex-1 text-xs font-medium border border-border rounded-xl py-2 hover:bg-muted/50">
            بازگشت
          </button>
          <button onClick={handleConfirm} disabled={loading} className="flex-1 text-xs font-medium bg-brand-orange text-white rounded-xl py-2 hover:bg-brand-orange-dark btn-press disabled:opacity-50">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "تأیید و ثبت"}
          </button>
        </div>
      </div>
    </div>
  );
}