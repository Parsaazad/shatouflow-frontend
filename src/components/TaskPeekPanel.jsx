import React, { useEffect, useState } from "react";
import AttachmentPanel from "@/components/attachments/Attachments";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { base44 } from "@/api/base44Client";
import { PRIORITIES, formatDuration } from "@/lib/constants";
import PersianDatePicker from "@/components/PersianDatePicker";
import UserAvatar from "@/components/UserAvatar";
import TaskFormModal from "@/components/TaskFormModal";
import { ExternalLink, Pencil, Loader2, Check } from "lucide-react";
import LiveWorkTime from "@/components/LiveWorkTime";
import CodeTextInput from "@/components/CodeTextInput";

// v6.5 — Plane-style peek panel for quick editing from the Kanban board.
const STATUSES = [
  { id: "To Do", label: "در صف", dot: "bg-muted-foreground" },
  { id: "In Progress", label: "در حال انجام", dot: "bg-primary" },
  { id: "Paused", label: "متوقف", dot: "bg-warning" },
  { id: "Blocked", label: "مسدود", dot: "bg-error" },
  { id: "Done", label: "تکمیل‌شده", dot: "bg-success" },
];

function useIsDesktop() {
  const q = "(min-width: 768px)";
  const [v, setV] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setV(m.matches);
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return v;
}

export default function TaskPeekPanel({ task, open, onClose, onMove }) {
  const queryClient = useQueryClient();
  const desktop = useIsDesktop();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [saving, setSaving] = useState("");
  const [saved, setSaved] = useState(false);
  const [fullEdit, setFullEdit] = useState(false);

  useEffect(() => {
    if (task) { setTitle(task.title || ""); setDesc(task.description || ""); }
  }, [task?.id, task?.title, task?.description]);

  if (!task) return null;

  const patch = async (key, data) => {
    setSaving(key);
    try {
      const updated = await base44.entities.Task.update(task.id, data);
      queryClient.setQueriesData({ queryKey: ["tasks"] }, (old) => (
        Array.isArray(old) ? old.map((t) => (t.id === task.id ? { ...t, ...(updated || data) } : t)) : old
      ));
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
      setSaved(true);
      setTimeout(() => setSaved(false), 1200);
    } catch (e) {
      console.error(e);
    }
    setSaving("");
  };

  const saveTitle = () => {
    const v = title.trim();
    if (v && v !== task.title) patch("title", { title: v });
    else setTitle(task.title || "");
  };
  const saveDesc = () => { if (desc !== (task.description || "")) patch("description", { description: desc }); };
  const prio = task.personal_priority || task.priority;

  return (
    <>
      <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
        <SheetContent
          side={desktop ? "left" : "bottom"}
          dir="rtl"
          className={desktop ? "w-[26rem] max-w-[92vw] sm:max-w-[26rem] overflow-y-auto p-5" : "max-h-[88dvh] rounded-t-3xl overflow-y-auto p-4 pb-safe"}
        >
          <div className="flex items-center gap-2 mb-3 pl-12 min-h-11">
            <SheetTitle className="text-xs font-medium text-muted-foreground">نمای سریع وظیفه</SheetTitle>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" /> : saved ? <Check className="w-3.5 h-3.5 text-success" /> : null}
          </div>

          <CodeTextInput
            value={title}
            onChange={setTitle}
            onBlur={saveTitle}
            onSubmit={() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }}
            ariaLabel="عنوان وظیفه"
            className="block w-full bg-transparent text-lg font-bold leading-snug outline-none rounded-xl px-2 py-1 -mx-2 hover:bg-muted/50 focus:bg-muted/50 text-base sm:text-lg"
            aria-label="عنوان"
          />

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-[11px] text-muted-foreground mb-1.5">وضعیت</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={task.status === s.id}
                    onClick={() => onMove?.(task, s.id)?.catch?.(() => {})}
                    className={`min-h-9 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 btn-press ${task.status === s.id ? "bg-primary text-primary-foreground" : "neu-raised text-foreground"}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${task.status === s.id ? "bg-primary-foreground" : s.dot}`} />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] text-muted-foreground mb-1.5">اولویت</p>
              <div className="flex flex-wrap gap-1.5">
                {PRIORITIES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => p.value !== task.priority && patch("priority", { priority: p.value })}
                    className={`min-h-9 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 btn-press ${prio === p.value ? "ring-2 ring-offset-1 ring-offset-background" : "neu-raised"}`}
                    style={prio === p.value ? { backgroundColor: p.color + "22", color: p.color, "--tw-ring-color": p.color } : undefined}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] text-muted-foreground mb-1.5">مهلت</p>
              <PersianDatePicker value={task.deadline || ""} onChange={(v) => patch("deadline", { deadline: v ? new Date(v).toISOString() : "" })} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-muted/50 p-2.5">
                <p className="text-[10px] text-muted-foreground mb-1">مسئول</p>
                <div className="flex items-center gap-1.5 min-w-0">
                  <UserAvatar id={task.assigned_to_id} name={task.assigned_to_name} className="w-6 h-6 rounded-full bg-brand-orange text-white text-[10px] font-bold" />
                  <span className="text-xs font-medium truncate">{task.assigned_to_name || "—"}</span>
                </div>
              </div>
              <div className="rounded-xl bg-muted/50 p-2.5">
                <p className="text-[10px] text-muted-foreground mb-1">زمان کار</p>
                <p className="text-xs font-bold"><LiveWorkTime task={task} className={`tabular-nums ${task.status === "In Progress" && task.timer_started_at ? "text-primary" : ""}`} /></p>
              </div>
            </div>

            {(task.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {task.tags.map((t) => <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-brand-blue-50 text-brand-blue">{t}</span>)}
              </div>
            )}

            <div>
              <p className="text-[11px] text-muted-foreground mb-1.5">توضیحات</p>
              <CodeTextInput
                multiline
                value={desc}
                onChange={setDesc}
                onBlur={saveDesc}
                placeholder="توضیحی بنویسید…"
                className="block w-full min-h-[96px] max-h-64 rounded-xl bg-background shadow-inset px-3 py-2 text-base sm:text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <AttachmentPanel parentType="task" parentId={task.id} />

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setFullEdit(true)} className="flex-1 min-h-11 rounded-xl neu-raised text-xs font-semibold inline-flex items-center justify-center gap-1.5 btn-press">
                <Pencil className="w-4 h-4" /> ویرایش کامل
              </button>
              <Link to={`/tasks/${task.id}`} className="flex-1 min-h-11 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 btn-press">
                <ExternalLink className="w-4 h-4" /> صفحه کامل
              </Link>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      {fullEdit && (
        <TaskFormModal open={fullEdit} onClose={() => setFullEdit(false)} editTask={task}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ["tasks"] })} />
      )}
    </>
  );
}
