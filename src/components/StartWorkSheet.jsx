import React, { useState } from "react";
import { X, Play, Loader2, Clock, User as UserIcon } from "lucide-react";
import { getPriorityConfig, formatPersianDateTime, formatDuration } from "@/lib/constants";
import InlineText from "@/components/InlineText";
import CodeTextInput from "@/components/CodeTextInput";

export default function StartWorkSheet({ open, onClose, tasks, onStart, onCreateStart, title = "وظایف شروع‌نشده", subtitle = "" }) {
  const [pendingId, setPendingId] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);

  const submitNew = async (e) => {
    e.preventDefault();
    const t = newTitle.trim();
    if (!t || creating || !onCreateStart) return;
    setCreating(true);
    try { await onCreateStart(t); setNewTitle(""); } catch (err) { console.error(err); } finally { setCreating(false); }
  };

  if (!open) return null;

  const handleStart = async (task) => {
    if (pendingId) return;
    setPendingId(task.id);
    try {
      await onStart(task);
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div
        className="bg-card text-card-foreground rounded-t-3xl w-full max-w-lg max-h-[80dvh] flex flex-col slide-up pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-border/60 shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-base">{title}</h3>
            {subtitle ? <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p> : null}
          </div>
          <button onClick={onClose} className="touch-target flex items-center justify-center rounded-full hover:bg-muted btn-press">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-3">
          {onCreateStart && (
            <form onSubmit={submitNew} className="flex items-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-2">
              <CodeTextInput
                value={newTitle}
                onChange={setNewTitle}
                onSubmit={() => submitNew({ preventDefault() {} })}
                placeholder="یک کار جدید بنویس و شروع کن…"
                className="flex-1 min-w-0 min-h-10 max-h-24 py-2 leading-6 bg-transparent px-2 text-sm outline-none"
              />
              <button type="submit" disabled={creating || !newTitle.trim()} className="shrink-0 h-10 px-3 rounded-xl bg-brand-orange text-white text-xs font-bold inline-flex items-center gap-1 btn-press disabled:opacity-50">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} شروع
              </button>
            </form>
          )}
          {tasks.length === 0 ? (
            <div className="text-center py-10">
              <Play className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">فعلاً وظیفه شروع‌نشده‌ای نداری.</p>
            </div>
          ) : (
            tasks.map((task) => {
              const priority = getPriorityConfig(task.personal_priority || task.priority);
              const isPending = pendingId === task.id;
              return (
                <div key={task.id} className="bg-card text-card-foreground rounded-2xl border border-border/60 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-semibold text-sm leading-snug"><InlineText text={task.title} /></p>
                    {task.status === "Blocked" && (
                      <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full bg-error-soft text-error">مسدود</span>
                    )}
                    {task.status === "Paused" && (
                      <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full bg-warning-soft text-warning">متوقف</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap mb-3">
                    <span className="flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md" style={{ backgroundColor: priority.color + "15", color: priority.color }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
                      {priority.label}
                    </span>
                    {task.creator_name && (
                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground bg-muted px-2 py-1 rounded-md">
                        <UserIcon className="w-3 h-3" /> <bdi>{task.creator_name}</bdi>
                      </span>
                    )}
                    {task.estimated_time > 0 && (
                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground bg-muted px-2 py-1 rounded-md">
                        <Clock className="w-3 h-3" /> {formatDuration(task.estimated_time)}
                      </span>
                    )}
                  </div>
                  {task.deadline && (
                    <p className="text-[11px] text-muted-foreground mb-3">
                      مهلت انجام: <span dir="auto">{formatPersianDateTime(task.deadline)}</span>
                    </p>
                  )}
                  <button
                    onClick={() => handleStart(task)}
                    disabled={!!pendingId}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-orange text-white font-bold text-sm btn-press disabled:opacity-60"
                  >
                    {isPending ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> در حال شروع...</>
                    ) : (
                      <><Play className="w-4 h-4" /> {task.status === "Paused" ? "ادامه این کار" : "شروع این کار"}</>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}