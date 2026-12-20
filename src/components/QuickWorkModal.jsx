import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { QUICK_WORK_TYPES } from "@/lib/constants";
import { base44 } from "@/api/base44Client";
import { pauseTask } from "@/lib/taskActions";
import { Loader2, Zap } from "lucide-react";
import FieldVoiceButton, { VoiceLabeledField } from "@/components/FieldVoiceButton";

export default function QuickWorkModal({ open, onClose, task, user, onStarted }) {
  const [form, setForm] = useState({ title: "", work_type: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) { setForm({ title: "", work_type: "", description: "" }); setError(""); }
  }, [open]);

  const handleSubmit = async () => {
    if (!form.title.trim()) return;
    setLoading(true);
    setError("");
    try {
      if (task.status === "In Progress") {
        await pauseTask(task.id, `کار کوتاه: ${form.title.trim()}`, user);
      }
      await base44.entities.QuickWork.create({
        task_id: task.id,
        task_title: task.title,
        user_id: user.id,
        user_name: user.full_name,
        department: task.department || user.department || "",
        title: form.title.trim(),
        work_type: form.work_type,
        description: form.description.trim(),
        started_at: new Date().toISOString(),
      });
      onStarted?.();
      onClose();
    } catch (e) {
      console.error(e);
      setError("ثبت کار کوتاه با خطا مواجه شد. دوباره تلاش کنید.");
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Zap className="w-5 h-5 text-amber-500" /> ثبت کار کوتاه</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground -mt-1">
          تسک اصلی متوقف می‌شود و پس از پایان کار کوتاه با یک کلیک به آن برمی‌گردید.
        </p>
        <div className="space-y-3 mt-1">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <Label className="text-sm">عنوان کار کوتاه *</Label>
              <FieldVoiceButton value={form.title} onChange={(v) => setForm({ ...form, title: v })} label="عنوان کار کوتاه" />
            </div>
            <Input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="مثلاً تماس با تأمین‌کننده" className="rounded-xl h-12" onKeyDown={e => { if (e.key === "Enter") handleSubmit(); }} />
          </div>
          <div>
            <Label className="mb-1.5 block text-sm">نوع کار</Label>
            <Select value={form.work_type} onValueChange={v => setForm({ ...form, work_type: v })}>
              <SelectTrigger className="rounded-xl h-12"><SelectValue placeholder="انتخاب..." /></SelectTrigger>
              <SelectContent>
                {QUICK_WORK_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <VoiceLabeledField label="توضیح (اختیاری)" value={form.description} onChange={(v) => setForm({ ...form, description: v })}>
            <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} className="rounded-xl" />
          </VoiceLabeledField>
          {error && <p className="text-xs text-error bg-error/10 rounded-xl px-3 py-2">{error}</p>}
        </div>
        <DialogFooter className="mt-3 gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading} className="rounded-xl flex-1 h-12">انصراف</Button>
          <Button onClick={handleSubmit} disabled={loading || !form.title.trim()} className="rounded-xl flex-1 h-12 bg-amber-500 hover:bg-amber-600 font-bold">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "شروع کار کوتاه"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}