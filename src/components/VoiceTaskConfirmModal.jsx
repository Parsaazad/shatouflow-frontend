import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { DEPARTMENTS, TASK_TYPES, PRIORITIES, formatTimer } from "@/lib/constants";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useVoiceRecorder } from "@/lib/useVoiceRecorder";
import { Loader2, Mic, Send, Square, Sparkles, AlertCircle } from "lucide-react";

export default function VoiceTaskConfirmModal({ open, onClose, onSaved, initialData }) {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", assigned_to_id: "", department: "", task_type: "", priority: "Medium", deadline: "", estimated_time: ""
  });
  const [activeField, setActiveField] = useState(null);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantMsg, setAssistantMsg] = useState("");
  const { recording, recordingTime, transcribing, error: voiceError, startRecording, stopAndTranscribe, cancelRecording } = useVoiceRecorder();

  useEffect(() => {
    if (open) {
      fetchUsers();
      if (initialData) {
        setForm({
          title: initialData.title || "",
          description: initialData.description || "",
          assigned_to_id: initialData.assigned_to_id || "",
          department: initialData.department || user?.department || "",
          task_type: initialData.task_type || "",
          priority: initialData.priority || "Medium",
          deadline: initialData.deadline ? new Date(initialData.deadline).toISOString().slice(0, 16) : "",
          estimated_time: initialData.estimated_time ? String(Math.round(initialData.estimated_time / 60)) : ""
        });
      }
      setAssistantMsg("");
      setAssistantInput("");
    }
  }, [open, initialData]);

  useEffect(() => {
    if (!open && recording) cancelRecording();
  }, [open]);

  const fetchUsers = async () => {
    try {
      const res = await base44.functions.invoke("listUsers", {});
      setUsers(res.data?.users || []);
    } catch (e) { console.error(e); }
  };

  const handleFieldVoice = async (fieldName) => {
    if (recording) {
      if (activeField === fieldName) {
        const transcript = await stopAndTranscribe();
        setActiveField(null);
        if (transcript) setForm(prev => ({ ...prev, [fieldName]: transcript }));
      } else {
        cancelRecording();
        setActiveField(null);
      }
    } else {
      setActiveField(fieldName);
      await startRecording();
    }
  };

  const handleAssistantFill = async (text) => {
    const content = text || assistantInput;
    if (!content.trim() || assistantLoading) return;
    setAssistantLoading(true);
    setAssistantInput("");
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `تو دستیار فرم وظیفه هستی. این فرم فعلی است:
${JSON.stringify({ ...form, estimated_time: form.estimated_time ? form.estimated_time + " دقیقه" : "" })}

مقادیر مجاز:
- department: ${DEPARTMENTS.map(d => d.value).join("، ")}
- task_type: ${TASK_TYPES.map(t => t.value).join("، ")}
- priority: ${PRIORITIES.map(p => p.value).join("، ")}

پیام کاربر: "${content}"

بر اساس پیام، فیلدهای مشخص‌شده را به‌روزرسانی کن. فقط فیلدهایی که کاربر به آن‌ها اشاره کرده را تغییر بده. برای فیلدهای انتخابی، حتماً یکی از مقادیر مجاز را انتخاب کن. deadline را با فرمت ISO (مثل 2026-07-01T14:00) بده. estimated_time را فقط عدد دقیقه بده.`,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            department: { type: "string" },
            task_type: { type: "string" },
            priority: { type: "string" },
            estimated_time: { type: "string" },
            deadline: { type: "string" },
            message: { type: "string", description: "پیام کوتاه فارسی درباره چه فیلدهایی تغییر کردند" }
          }
        }
      });
      setForm(prev => ({
        ...prev,
        title: result.title?.trim() || prev.title,
        description: result.description?.trim() || prev.description,
        department: result.department?.trim() || prev.department,
        task_type: result.task_type?.trim() || prev.task_type,
        priority: result.priority?.trim() || prev.priority,
        estimated_time: result.estimated_time?.trim() || prev.estimated_time,
        deadline: result.deadline?.trim() || prev.deadline,
      }));
      setAssistantMsg(result.message || "فرم به‌روزرسانی شد.");
    } catch (e) {
      setAssistantMsg("خطا در پردازش. دوباره تلاش کنید.");
    }
    setAssistantLoading(false);
  };

  const handleAssistantVoice = async () => {
    if (recording) {
      const transcript = await stopAndTranscribe();
      if (transcript) await handleAssistantFill(transcript);
    } else {
      await startRecording();
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) return;
    setLoading(true);
    try {
      const assignedUser = users.find(u => u.id === form.assigned_to_id);
      const data = {
        title: form.title,
        description: form.description,
        assigned_to_id: form.assigned_to_id,
        assigned_to_name: assignedUser?.full_name || user.full_name,
        department: form.department,
        task_type: form.task_type,
        priority: form.priority,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        estimated_time: form.estimated_time ? parseFloat(form.estimated_time) * 60 : 0,
        creator_id: user.id,
        creator_name: user.full_name,
      };
      await base44.entities.Task.create(data);
      if (form.assigned_to_id && form.assigned_to_id !== user.id) {
        try {
          await base44.entities.Notification.create({
            user_id: form.assigned_to_id,
            title: "وظیفه جدید",
            message: `${user.full_name} وظیفه «${form.title}» را به شما محول کرد`,
            type: "assignment",
            is_urgent: form.priority === "Urgent" || form.priority === "Critical",
            link: "/tasks"
          });
        } catch {}
      }
      onSaved?.();
      onClose();
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const canAssign = true;

  const MicButton = ({ field, label }) => {
    const isActive = activeField === field && recording;
    return (
      <button
        type="button"
        onClick={() => handleFieldVoice(field)}
        className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center btn-press transition-colors touch-target ${
          isActive ? "bg-red-500 text-white timer-pulse" : "bg-brand-blue-50 text-brand-blue hover:bg-brand-blue-100"
        }`}
        title={`ضبط صوتی برای ${label}`}
      >
        {isActive ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      </button>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-orange" />
            تأیید و تکمیل وظیفه
          </DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground -mt-2">دستیار این وظیفه را از صدای شما استخراج کرد. اطلاعات را بررسی، ویرایش یا با صدا تکمیل کنید.</p>

        <div className="space-y-3 mt-1">
          <div>
            <Label className="mb-1.5 block text-sm">عنوان وظیفه *</Label>
            <div className="flex gap-1.5">
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="عنوان..." className="rounded-xl flex-1" />
              <MicButton field="title" label="عنوان" />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block text-sm">توضیحات</Label>
            <div className="flex gap-1.5">
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="توضیحات..." rows={2} className="rounded-xl flex-1" />
              <MicButton field="description" label="توضیحات" />
            </div>
          </div>
          {canAssign && (
            <div>
              <Label className="mb-1.5 block text-sm">مسئول</Label>
              <Select value={form.assigned_to_id} onValueChange={v => setForm({ ...form, assigned_to_id: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="انتخاب شخص..." /></SelectTrigger>
                <SelectContent>
                  {users.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name} — {u.job_title || u.department}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block text-sm">دپارتمان</Label>
              <Select value={form.department} onValueChange={v => setForm({ ...form, department: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="..." /></SelectTrigger>
                <SelectContent>{DEPARTMENTS.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block text-sm">نوع</Label>
              <Select value={form.task_type} onValueChange={v => setForm({ ...form, task_type: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="..." /></SelectTrigger>
                <SelectContent>{TASK_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block text-sm">اولویت</Label>
              <Select value={form.priority} onValueChange={v => setForm({ ...form, priority: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block text-sm">زمان تخمینی (دقیقه)</Label>
              <Input type="number" value={form.estimated_time} onChange={e => setForm({ ...form, estimated_time: e.target.value })} placeholder="مثلا ۶۰" className="rounded-xl" />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block text-sm">ددلاین</Label>
            <Input type="datetime-local" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} className="rounded-xl" />
          </div>
        </div>

        {activeField && recording && (
          <div className="flex items-center gap-2 bg-red-50 text-red-600 rounded-xl px-3 py-2 text-sm">
            <div className="w-2 h-2 rounded-full bg-red-500 timer-pulse" />
            در حال ضبط برای فیلد «{activeField === "title" ? "عنوان" : "توضیحات"}»
            <span className="font-mono mr-auto">{formatTimer(recordingTime)}</span>
            <button onClick={() => handleFieldVoice(activeField)} className="text-xs font-medium">توقف و ثبت</button>
          </div>
        )}
        {voiceError && <p className="text-xs text-error text-center flex items-center justify-center gap-1"><AlertCircle className="w-3 h-3" />{voiceError}</p>}
        {transcribing && <p className="text-xs text-muted-foreground text-center">در حال تبدیل صوت به متن...</p>}
        {assistantMsg && <p className="text-xs text-brand-orange bg-brand-orange-50 rounded-lg px-3 py-2">{assistantMsg}</p>}

        <div className="bg-muted/40 rounded-xl p-2.5">
          <p className="text-[11px] text-muted-foreground mb-1.5 flex items-center gap-1"><Sparkles className="w-3 h-3" /> تکمیل با دستیار (صوتی یا متنی)</p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleAssistantVoice}
              disabled={assistantLoading}
              className={`w-8 h-8 rounded-lg flex items-center justify-center btn-press shrink-0 transition-colors ${recording ? "bg-red-500 text-white timer-pulse" : "bg-brand-blue-50 text-brand-blue"}`}
            >
              {transcribing || assistantLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={assistantInput}
              onChange={e => setAssistantInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAssistantFill()}
              placeholder={recording ? `در حال ضبط... ${formatTimer(recordingTime)}` : "مثلا: اولویتش فوری باشه، ددلاین فردا ظهر"}
              disabled={assistantLoading}
              className="flex-1 bg-card rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30"
            />
            <button
              onClick={() => handleAssistantFill()}
              disabled={(!assistantInput.trim() && !recording) || assistantLoading}
              className="w-8 h-8 rounded-lg bg-brand-orange text-white flex items-center justify-center btn-press shrink-0 disabled:opacity-40"
            >
              {assistantLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <DialogFooter className="mt-2 gap-2">
          <Button variant="outline" onClick={onClose} className="rounded-xl flex-1">انصراف</Button>
          <Button onClick={handleSubmit} disabled={loading || !form.title.trim()} className="rounded-xl flex-1 bg-brand-orange hover:bg-brand-orange-dark">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "ایجاد وظیفه"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}