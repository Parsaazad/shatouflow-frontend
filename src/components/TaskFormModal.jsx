import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { DEPARTMENTS, TASK_TYPES, PRIORITIES } from "@/lib/constants";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { logAudit, AUDIT_ACTIONS } from "@/lib/auditLog";
import { Loader2, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import PersianDatePicker from "@/components/PersianDatePicker";
import RecipientModeSelector from "@/components/RecipientModeSelector";
import TaskVoiceRecorder from "@/components/TaskVoiceRecorder";
import FieldVoiceButton from "@/components/FieldVoiceButton";
import CollaboratorPicker from "@/components/task-collaborators/CollaboratorPicker";
import CodeTextInput from "@/components/CodeTextInput";

const TIME_PRESETS = [
  { label: "۱۵ دقیقه", value: "15" },
  { label: "۳۰ دقیقه", value: "30" },
  { label: "۱ ساعت", value: "60" },
  { label: "۲ ساعت", value: "120" },
  { label: "۴ ساعت", value: "240" },
];

function formatDeadlineSummary(deadlineStr) {
  if (!deadlineStr) return null;
  try {
    const d = new Date(deadlineStr);
    if (isNaN(d.getTime())) return null;
    const datePart = d.toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
    const timePart = d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
    return `${datePart}، ساعت ${timePart}`;
  } catch {
    return null;
  }
}

export default function TaskFormModal({ open, onClose, onSaved, editTask, defaultDepartment, defaultDeadline, defaultFolder, defaultAssignee }) {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [touched, setTouched] = useState(false);
  const [recipientMode, setRecipientMode] = useState("self");
  const [voiceNotes, setVoiceNotes] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const titleRef = useRef(null);
  const [form, setForm] = useState({
    title: "", description: "", assigned_to_id: "", department: "", task_type: "", priority: "Medium", deadline: "", estimated_time: "", folder_id: ""
  });

  // همه کاربران می‌توانند برای خود و همکاران وظیفه ایجاد کنند
  const canAssign = true;
  const assignedUser = users.find(u => u.id === form.assigned_to_id);
  const deadlineSummary = formatDeadlineSummary(form.deadline);

  useEffect(() => {
    if (open) {
      setError("");
      setSaved(false);
      setTouched(false);
      if (canAssign) fetchUsers();
      fetchFolders();
      if (editTask) {
        setRecipientMode(editTask.assigned_to_id && editTask.assigned_to_id !== user?.id ? "other" : "self");
        setVoiceNotes(editTask.voice_notes || []);
        base44.entities.TaskCollaborator.filter({ task_id: editTask.id, status: "active" }, "-added_at", 50)
          .then(existing => setCollaborators((existing || []).map(c => ({ user_id: c.user_id, user_name: c.user_name, role: c.role, note: c.note || "" }))))
          .catch(() => setCollaborators([]));
        setForm({
          title: editTask.title || "",
          description: editTask.description || "",
          assigned_to_id: editTask.assigned_to_id || "",
          department: editTask.department || "",
          task_type: editTask.task_type || "",
          priority: editTask.priority || "Medium",
          deadline: editTask.deadline || "",
          estimated_time: editTask.estimated_time ? String(Math.round(editTask.estimated_time / 60)) : "",
          folder_id: editTask.folder_id || ""
        });
      } else {
        setRecipientMode(defaultAssignee && defaultAssignee !== user?.id ? "other" : "self");
        setVoiceNotes([]);
        setCollaborators([]);
        setForm({
          title: "", description: "", assigned_to_id: defaultAssignee || user?.id || "",
          department: defaultDepartment || user?.department || "",
          task_type: "", priority: "Medium",
          deadline: defaultDeadline ? new Date(defaultDeadline).toISOString() : "",
          estimated_time: "",
          folder_id: defaultFolder || ""
        });
      }
      setTimeout(() => titleRef.current?.focus(), 150);
    }
  }, [open, editTask, defaultDeadline, defaultFolder, defaultAssignee]);

  const fetchUsers = async () => {
    try {
      const session = JSON.parse(localStorage.getItem('shatouflow_session') || '{}');
      const res = await base44.functions.invoke("employeeAuth", { action: "listAllEmployees", employee_id: session.employee_id });
      setUsers(res.data?.employees || []);
    } catch (e) {
      console.error("Failed to fetch users:", e);
    }
  };

  const fetchFolders = async () => {
    try {
      const own = await base44.entities.Folder.filter({ creator_id: user.id }, "sort_order", 50);
      const shared = await base44.entities.Folder.filter({ is_shared: true }, "sort_order", 50);
      const ownIds = new Set(own.map(f => f.id));
      setFolders([...own, ...shared.filter(f => !ownIds.has(f.id))]);
    } catch (_e) { /* ignore */ }
  };

  const titleInvalid = touched && !form.title.trim();
  const isOtherMode = canAssign && recipientMode === "other";
  const selectedInactive = isOtherMode && assignedUser && assignedUser.is_active === false;
  const assigneeMissing = isOtherMode && (!form.assigned_to_id || form.assigned_to_id === user?.id);
  const submitDisabled = loading || selectedInactive || assigneeMissing;

  const handleSubmit = async () => {
    setTouched(true);
    if (!form.title.trim()) {
      titleRef.current?.focus();
      return;
    }
    if (submitDisabled) return;
    setLoading(true);
    setError("");
    try {
      const effectiveAssigneeId = !canAssign && editTask
        ? (editTask.assigned_to_id || user.id)
        : (isOtherMode ? form.assigned_to_id : user.id);
      const assignedUser2 = users.find(u => u.id === effectiveAssigneeId);
      const data = {
        title: form.title.trim(),
        description: form.description.trim(),
        voice_notes: voiceNotes,
        assigned_to_id: effectiveAssigneeId,
        assigned_to_name: effectiveAssigneeId === user.id ? user.full_name : (assignedUser2?.full_name || editTask?.assigned_to_name || ""),
        department: form.department,
        task_type: form.task_type,
        priority: form.priority,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        estimated_time: form.estimated_time ? parseFloat(form.estimated_time) * 60 : 0,
        creator_id: editTask ? (editTask.creator_id || user.id) : user.id,
        creator_name: editTask ? (editTask.creator_name || user.full_name) : user.full_name,
        folder_id: form.folder_id || null,
      };
      if (editTask) {
        await base44.entities.Task.update(editTask.id, data);
        // Sync collaborators: remove ones no longer in list, add new ones
        try {
          const existing = await base44.entities.TaskCollaborator.filter({ task_id: editTask.id, status: "active" }, "-added_at", 50);
          const selectedIds = new Set(collaborators.map(c => c.user_id));
          for (const ex of existing) {
            if (!selectedIds.has(ex.user_id)) {
              await base44.entities.TaskCollaborator.update(ex.id, { status: "removed" });
            }
          }
          const existingIds = new Set(existing.map(c => c.user_id));
          for (const c of collaborators) {
            if (!existingIds.has(c.user_id)) {
              await base44.entities.TaskCollaborator.create({
                task_id: editTask.id, task_title: data.title,
                user_id: c.user_id, user_name: c.user_name, role: c.role, note: c.note || "",
                added_by: user.id, added_by_name: user.full_name, status: "active",
              });
              try {
                await base44.entities.Notification.create({
                  user_id: c.user_id, title: "به یک تسک اضافه شدید",
                  message: `${user.full_name} شما را به تسک «${data.title}» اضافه کرد`,
                  type: "assignment", task_id: editTask.id, link: `/tasks/${editTask.id}`,
                });
              } catch (_e) { /* non-critical */ }
            } else {
              const match = existing.find(e => e.user_id === c.user_id);
              if (match && (match.role !== c.role || (match.note || "") !== (c.note || ""))) {
                await base44.entities.TaskCollaborator.update(match.id, { role: c.role, note: c.note || "" });
              }
            }
          }
        } catch (_e) { /* non-critical */ }
        await logAudit({ user, action: AUDIT_ACTIONS.TASK_UPDATED, entityType: "Task", entityId: editTask.id, entityName: data.title, details: "ویرایش وظیفه" });
        try {
          await base44.entities.ActivityLog.create({
            action: "task_updated",
            task_id: editTask.id,
            task_title: data.title,
            user_id: user.id,
            user_name: user.full_name,
            details: "ویرایش وظیفه",
            department: data.department || "",
          });
        } catch (e) { /* non-critical */ }
        try {
          if (data.assigned_to_id && data.assigned_to_id !== user.id) {
            const deadlineText = data.deadline ? ` — مهلت: ${new Date(data.deadline).toLocaleDateString("fa-IR")}` : "";
            await base44.entities.Notification.create({
              user_id: data.assigned_to_id,
              title: "وظیفه به‌روزرسانی شد",
              message: `${user.full_name} وظیفه «${data.title}» را ویرایش کرد${deadlineText}`,
              type: "info",
              task_id: editTask.id,
              link: `/tasks/${editTask.id}`,
            });
          }
        } catch (e) { /* non-critical */ }
      } else {
        const created = await base44.entities.Task.create(data);
        // Create collaborator records
        for (const c of collaborators) {
          try {
            await base44.entities.TaskCollaborator.create({
              task_id: created.id, task_title: data.title,
              user_id: c.user_id, user_name: c.user_name, role: c.role, note: c.note || "",
              added_by: user.id, added_by_name: user.full_name, status: "active",
            });
            try {
              await base44.entities.Notification.create({
                user_id: c.user_id, title: "به یک تسک اضافه شدید",
                message: `${user.full_name} شما را به تسک «${data.title}» اضافه کرد`,
                type: "assignment", task_id: created.id, link: `/tasks/${created.id}`,
              });
            } catch (_e) { /* non-critical */ }
          } catch (_e) { /* non-critical */ }
        }
        await logAudit({ user, action: AUDIT_ACTIONS.TASK_CREATED, entityType: "Task", entityId: created.id, entityName: data.title, details: `ایجاد وظیفه: ${data.title}` });
        try {
        if (data.assigned_to_id && data.assigned_to_id !== user.id) {
          const deadlineText = data.deadline ? ` — مهلت: ${new Date(data.deadline).toLocaleDateString("fa-IR")}` : "";
          await base44.entities.Notification.create({
            user_id: data.assigned_to_id,
            title: "📋 وظیفه جدید تعیین شد",
            message: `${user.full_name} وظیفه «${data.title}» را به شما محول کرد${deadlineText}`,
            type: "assignment",
            is_urgent: form.priority === "Urgent" || form.priority === "Critical",
            task_id: created.id,
            link: `/tasks/${created.id}`
          });
        }
        } catch (e) { /* non-critical */ }
      }
      setSaved(true);
      onSaved?.();
      setTimeout(() => onClose(), 700);
    } catch (e) {
      console.error(e);
      setError("ذخیره وظیفه با خطا مواجه شد. دوباره تلاش کنید.");
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[92vh] overflow-y-auto rounded-2xl">
        {saved ? (
          <div className="py-12 flex flex-col items-center gap-3 fade-in">
            <CheckCircle2 className="w-14 h-14 text-success" />
            <p className="font-bold text-lg">{editTask ? "تغییرات ذخیره شد" : "وظیفه ایجاد شد"}</p>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{editTask ? "ویرایش وظیفه" : "ایجاد وظیفه جدید"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              {editTask && editTask.status && editTask.status !== "To Do" && (
                <div className="flex items-start gap-2 rounded-xl bg-muted/60 border border-border/60 px-3 py-2 text-[11px] leading-5 text-muted-foreground">
                  <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-brand-orange" />
                  <span>
                    {editTask.status === "Done"
                      ? "این وظیفه تکمیل شده است. با ذخیره تغییرات، وضعیت «تکمیل‌شده»، زمان کار و تاریخچه آن حفظ می‌شود."
                      : editTask.status === "In Progress"
                        ? "این وظیفه در حال انجام است. با ذخیره تغییرات، تایمر متوقف نمی‌شود و زمان ثبت‌شده حفظ می‌شود."
                        : "با ذخیره تغییرات، وضعیت فعلی وظیفه و زمان ثبت‌شده آن حفظ می‌شود."}
                  </span>
                </div>
              )}
              <div>
                <Label className="mb-1.5 block text-sm">عنوان وظیفه *</Label>
                <div className="flex gap-1.5">
                  <CodeTextInput
                    ref={titleRef}
                    value={form.title}
                    onChange={v => setForm(f => ({ ...f, title: v }))}
                    onSubmit={() => handleSubmit()}
                    placeholder="چه کاری باید انجام شود؟"
                    ariaLabel="عنوان وظیفه"
                    className={`block w-full min-w-0 min-h-12 max-h-32 rounded-xl bg-card px-3 py-3 text-base leading-6 shadow-inset focus-visible:ring-2 focus-visible:ring-ring/40 flex-1 ${titleInvalid ? "ring-1 ring-error focus-visible:ring-error" : ""}`}
                  />
                  <FieldVoiceButton
                    value={form.title}
                    onChange={(v) => setForm({ ...form, title: v })}
                    label="عنوان"
                  />
                </div>
                {titleInvalid && <p className="text-xs text-error mt-1">عنوان وظیفه الزامی است</p>}
              </div>

              <div>
                <Label className="mb-1.5 block text-sm">توضیحات</Label>
                <div className="flex gap-1.5">
                  <CodeTextInput multiline value={form.description} onChange={v => setForm(f => ({ ...f, description: v }))} placeholder="جزئیات، لینک‌ها و نکات مهم..." ariaLabel="توضیحات" className="block w-full min-w-0 min-h-[72px] max-h-60 rounded-xl bg-card px-3 py-3 text-base leading-6 shadow-inset focus-visible:ring-2 focus-visible:ring-ring/40 flex-1" />
                  <FieldVoiceButton
                    value={form.description}
                    onChange={(v) => setForm({ ...form, description: v })}
                    label="توضیحات"
                  />
                </div>
              </div>

              <div>
                <Label className="mb-1.5 block text-sm">دستورالعمل صوتی</Label>
                <TaskVoiceRecorder voiceNotes={voiceNotes} onChange={setVoiceNotes} creatorName={user?.full_name} />
              </div>

              <div>
                <Label className="mb-1.5 block text-sm">اولویت</Label>
                <div className="flex gap-1.5">
                  {PRIORITIES.map(p => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setForm({ ...form, priority: p.value })}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-medium border btn-press transition-all ${
                        form.priority === p.value
                          ? `${p.bg} ${p.text} ${p.border} ring-2 ring-offset-1`
                          : "bg-muted/40 text-muted-foreground border-transparent"
                      }`}
                      style={form.priority === p.value ? { "--tw-ring-color": p.color } : undefined}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {canAssign && (
                <RecipientModeSelector
                  mode={recipientMode}
                  onModeChange={(m) => {
                    setRecipientMode(m);
                    setForm({ ...form, assigned_to_id: m === "self" ? user.id : "" });
                  }}
                  users={users}
                  selectedId={form.assigned_to_id}
                  onSelect={(v) => setForm({ ...form, assigned_to_id: v })}
                  currentUser={user}
                />
              )}
              {isOtherMode && assigneeMissing && touched && (
                <p className="text-xs text-error -mt-2">برای ایجاد وظیفه برای همکار، انتخاب مسئول الزامی است</p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="mb-1.5 block text-sm">دپارتمان</Label>
                  <Select value={form.department} onValueChange={v => setForm({ ...form, department: v })}>
                    <SelectTrigger className="rounded-xl h-12"><SelectValue placeholder="انتخاب..." /></SelectTrigger>
                    <SelectContent>
                      {DEPARTMENTS.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="mb-1.5 block text-sm">نوع وظیفه</Label>
                  <Select value={form.task_type} onValueChange={v => setForm({ ...form, task_type: v })}>
                    <SelectTrigger className="rounded-xl h-12"><SelectValue placeholder="انتخاب..." /></SelectTrigger>
                    <SelectContent>
                      {TASK_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="mb-1.5 block text-sm">زمان تخمینی</Label>
                <div className="flex gap-1.5 flex-wrap mb-2">
                  {TIME_PRESETS.map(t => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setForm({ ...form, estimated_time: form.estimated_time === t.value ? "" : t.value })}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium btn-press transition-colors ${
                        form.estimated_time === t.value ? "bg-brand-orange text-white" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <Input type="number" min="0" value={form.estimated_time} onChange={e => setForm({ ...form, estimated_time: e.target.value })} placeholder="یا تعداد دقیقه را وارد کنید..." className="rounded-xl h-12" />
              </div>

              {folders.length > 0 && (
                <div>
                  <Label className="mb-1.5 block text-sm">پوشه</Label>
                  <Select value={form.folder_id || "none"} onValueChange={v => setForm({ ...form, folder_id: v === "none" ? "" : v })}>
                    <SelectTrigger className="rounded-xl h-12"><SelectValue placeholder="بدون پوشه" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون پوشه</SelectItem>
                      {folders.map(f => (
                        <SelectItem key={f.id} value={f.id}>{f.name}{f.is_shared ? " (مشترک)" : ""}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label className="mb-1.5 block text-sm">ددلاین</Label>
                <PersianDatePicker value={form.deadline} onChange={v => setForm({ ...form, deadline: v })} />
                {deadlineSummary && (
                  <div className="mt-2 flex items-center gap-2 bg-brand-orange/5 border border-brand-orange/20 rounded-xl px-3 py-2">
                    <Clock className="w-4 h-4 text-brand-orange shrink-0" />
                    <span className="text-sm text-foreground font-medium" dir="rtl">
                      مهلت انجام: {deadlineSummary}
                    </span>
                  </div>
                )}
              </div>

              <CollaboratorPicker
                users={users}
                selected={collaborators}
                onChange={setCollaborators}
                currentUser={user}
                selfUserId={form.assigned_to_id || user?.id}
              />

              {error && (
                <div className="flex items-center gap-2 text-sm text-error bg-error/10 rounded-xl p-3">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
            <DialogFooter className="mt-4 gap-2">
              <Button variant="outline" onClick={onClose} disabled={loading} className="rounded-xl flex-1 h-12">انصراف</Button>
              <Button onClick={handleSubmit} disabled={submitDisabled} className="rounded-xl flex-1 h-12 bg-brand-orange hover:bg-brand-orange-dark font-bold">
                {loading ? (
                  <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {editTask ? "در حال ذخیره..." : "در حال ایجاد..."}</span>
                ) : editTask ? "ذخیره تغییرات" : "ایجاد وظیفه"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}