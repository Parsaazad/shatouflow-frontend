import React, { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Pause, Check, Clock, Loader2, Plus, ChevronDown, Layers, Play } from "lucide-react";
import { formatTimer, getPriorityConfig } from "@/lib/constants";
import { pauseTask, finishTask, startTask, resumeTask, createAndStartTask } from "@/lib/taskActions";
import PauseReasonModal from "./PauseReasonModal";
import StartWorkSheet from "./StartWorkSheet";
import InlineText from "@/components/InlineText";

// v6.5 — Active tasks dock: a person can run several tasks at the same time.
// Each running task has its own live timer and its own pause / finish actions,
// and another task can be started without stopping the current ones.

const toFa = (n) => Number(n || 0).toLocaleString("fa-IR");

function elapsedOf(task, now) {
  if (!task?.timer_started_at) return task?.actual_work_time || 0;
  const started = new Date(task.timer_started_at).getTime();
  return (task.actual_work_time || 0) + Math.max(0, Math.floor((now - started) / 1000));
}

function byStartDesc(a, b) {
  return new Date(b.timer_started_at) - new Date(a.timer_started_at);
}

export default function TimerBar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  const [pauseTarget, setPauseTarget] = useState(null);
  const [finishTarget, setFinishTarget] = useState(null);
  const [pending, setPending] = useState({}); // taskId -> "pause" | "finish"
  const [open, setOpen] = useState(false);
  const [showStart, setShowStart] = useState(false);
  const [startable, setStartable] = useState([]);

  // Key is a child of ["activeTask", userId] so every existing invalidation of
  // "activeTask" refreshes the dock as well.
  const { data } = useQuery({
    queryKey: ["activeTask", user?.id, "dock"],
    queryFn: async () => {
      const running = (tasks) => (tasks || []).filter((t) => t.status === "In Progress" && t.timer_started_at).sort(byStartDesc);
      const mine = running(await base44.entities.Task.filter(
        { assigned_to_id: user.id, status: "In Progress" }, "-created_date", 30
      ));
      if (mine.length) return { own: mine, other: null };
      const created = await base44.entities.Task.filter(
        { creator_id: user.id, status: "In Progress" }, "-created_date", 20
      );
      const fromCreated = running((created || []).filter((t) => t.assigned_to_id !== user.id))[0];
      if (fromCreated) return { own: [], other: fromCreated };
      const collabRows = await base44.entities.TaskCollaborator.filter(
        { user_id: user.id, status: "active" }, "-created_date", 50
      );
      const collabIds = [...new Set((collabRows || []).map((c) => c.task_id).filter(Boolean))];
      if (!collabIds.length) return { own: [], other: null };
      const collabTasks = await base44.entities.Task.filter(
        { id: { $in: collabIds }, status: "In Progress" }, "-created_date", 20
      );
      return { own: [], other: running(collabTasks)[0] || null };
    },
    enabled: !!user?.id,
    refetchInterval: 5000,
  });

  const own = data?.own || [];
  const other = data?.other || null;
  const count = own.length;

  useEffect(() => {
    if (!count && !other) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [count, other]);

  useEffect(() => { if (count < 2) setOpen(false); }, [count]);

  const location = useLocation();
  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["activeTask"] });
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    queryClient.invalidateQueries({ queryKey: ["task"] });
  };

  const dropLocal = (taskId) => {
    queryClient.setQueryData(["activeTask", user?.id, "dock"], (old) => (
      old ? { ...old, own: (old.own || []).filter((t) => t.id !== taskId) } : old
    ));
  };

  const run = async (task, kind, fn) => {
    setPending((p) => ({ ...p, [task.id]: kind }));
    try {
      await fn();
      dropLocal(task.id);
      invalidate();
    } catch (e) {
      console.error(e);
    }
    setPending((p) => { const n = { ...p }; delete n[task.id]; return n; });
  };

  const handlePause = (reason) => {
    const task = pauseTarget;
    setPauseTarget(null);
    if (task) run(task, "pause", () => pauseTask(task.id, reason, user));
  };

  const handleFinish = () => {
    const task = finishTarget;
    setFinishTarget(null);
    if (task) run(task, "finish", () => finishTask(task.id, user));
  };

  const openStartSheet = async () => {
    setOpen(false);
    setShowStart(true);
    try {
      const rows = await base44.entities.Task.filter(
        { assigned_to_id: user.id, status: { $in: ["To Do", "Paused", "Blocked", "Delayed"] } }, "-created_date", 50
      );
      const rank = (t) => (t.status === "Paused" ? 0 : t.status === "Blocked" ? 2 : 1);
      setStartable((rows || []).slice().sort((a, b) => rank(a) - rank(b)));
    } catch (e) {
      setStartable([]);
    }
  };

  const startAnother = async (task) => {
    if (task.status === "Paused") await resumeTask(task.id, user);
    else await startTask(task.id, user);
    invalidate();
    setShowStart(false);
  };

  const totalLabel = useMemo(() => (count > 1 ? `${toFa(count)} کار هم‌زمان` : ""), [count]);

  if (!count && !other) return null;

  // ---- read-only bar for a task I created / collaborate on (unchanged behaviour)
  if (!count && other) {
    return (
      <div className="sticky top-14 z-30 px-4 py-2.5 shadow-sm bg-brand-orange text-white">
        <div className="flex items-center gap-2 max-w-3xl mx-auto min-w-0" onClick={() => navigate(`/tasks/${other.id}`)}>
          <div className="w-2 h-2 rounded-full shrink-0 bg-white timer-pulse" />
          <Clock className="w-4 h-4 shrink-0" />
          <span className="font-mono font-bold text-base tabular-nums">{formatTimer(elapsedOf(other, now))}</span>
          <span className="text-xs opacity-90 truncate">
            {other.assigned_to_name ? `${other.assigned_to_name} — ` : ""}<InlineText text={other.title} invert />
          </span>
        </div>
      </div>
    );
  }

  const lead = own[0];
  const leadPending = pending[lead.id];

  return (
    <>
      <div className="sticky top-14 z-30" dir="rtl">
        <div className={`relative z-20 px-3 sm:px-4 py-2 shadow-sm transition-colors ${leadPending && count === 1 ? "bg-muted text-muted-foreground" : "bg-brand-orange text-white"}`}>
          <div className="flex items-center justify-between gap-2 max-w-3xl mx-auto">
            {count === 1 ? (
              <button type="button" className="flex items-center gap-2 min-w-0 flex-1 text-right" onClick={() => navigate(`/tasks/${lead.id}`)}>
                <span className={`w-2 h-2 rounded-full shrink-0 ${leadPending ? "bg-muted-foreground" : "bg-white timer-pulse"}`} />
                {leadPending ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" /> : <Clock className="w-4 h-4 shrink-0" />}
                <span className="font-mono font-bold text-base tabular-nums">{formatTimer(elapsedOf(lead, now))}</span>
                <span className="text-xs opacity-90 truncate">
                  {leadPending === "pause" ? "در حال ثبت توقف..." : leadPending === "finish" ? "در حال ثبت تکمیل..." : lead.title}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label="نمایش کارهای در جریان"
                className="flex items-center gap-2 min-w-0 flex-1 text-right min-h-11 btn-press"
              >
                <span className="relative shrink-0 w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                  <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-brand-orange text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {toFa(count)}
                  </span>
                </span>
                <span className="flex flex-col min-w-0 leading-tight">
                  <span className="text-[11px] opacity-90 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-white timer-pulse shrink-0" />
                    {totalLabel}
                  </span>
                  <span className="text-xs font-semibold truncate">
                    <span className="font-mono tabular-nums">{formatTimer(elapsedOf(lead, now))}</span>
                    <span className="opacity-90 font-normal"> · <InlineText text={lead.title} invert /></span>
                  </span>
                </span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
              </button>
            )}

            {count > 1 && (
              <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-[45%]" style={{ scrollbarWidth: "none" }}>
                {own.slice(1, 4).map((t) => (
                  <button key={t.id} type="button" onClick={() => setOpen(true)}
                    className="shrink-0 inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 rounded-xl px-2.5 py-1.5 text-[11px] max-w-[11rem]">
                    <span className="font-mono tabular-nums font-semibold">{formatTimer(elapsedOf(t, now))}</span>
                    <span className="truncate opacity-90"><InlineText text={t.title} invert /></span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              {count === 1 && (
                <>
                  <button
                    onClick={() => setPauseTarget(lead)}
                    disabled={!!leadPending}
                    className="min-h-11 px-2.5 min-[400px]:px-3 rounded-xl bg-white/20 inline-flex items-center gap-1 text-xs font-semibold btn-press disabled:opacity-50"
                    aria-label="توقف"
                  >
                    <Pause className="w-4 h-4" /> <span className="hidden min-[400px]:inline">توقف</span>
                  </button>
                  <button
                    onClick={() => setFinishTarget(lead)}
                    disabled={!!leadPending}
                    className="min-h-11 px-2.5 min-[400px]:px-3 rounded-xl bg-white/20 inline-flex items-center gap-1 text-xs font-semibold btn-press disabled:opacity-50"
                    aria-label="پایان"
                  >
                    <Check className="w-4 h-4" /> <span className="hidden min-[400px]:inline">پایان</span>
                  </button>
                </>
              )}
              <button
                onClick={openStartSheet}
                className="min-h-11 min-w-11 px-2.5 rounded-xl bg-white text-brand-orange inline-flex items-center justify-center gap-1 text-xs font-bold btn-press shadow-sm"
                aria-label="شروع یک کار دیگر بدون توقف کار فعلی"
                title="شروع یک کار دیگر (کار فعلی متوقف نمی‌شود)"
              >
                <Plus className="w-4 h-4" /> <span className="hidden sm:inline">کار دیگر</span>
              </button>
            </div>
          </div>
        </div>

        {open && count > 1 && (
          <>
            <div className="fixed inset-0 z-0 bg-black/30 fade-in" onClick={() => setOpen(false)} aria-hidden="true" />
            <div className="absolute z-10 inset-x-0 top-full px-2 sm:px-4 pt-2">
              <div className="max-w-3xl mx-auto bg-card text-card-foreground rounded-2xl border border-border/60 shadow-lift overflow-hidden slide-up">
                <div className="flex items-center justify-between px-4 pt-3 pb-2">
                  <div>
                    <p className="font-bold text-sm">کارهای در جریان</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">زمان هر کار جداگانه شمرده می‌شود.</p>
                  </div>
                  <span className="text-[11px] font-semibold text-brand-orange bg-brand-orange/10 rounded-full px-2.5 py-1">{totalLabel}</span>
                </div>
                <ul className="max-h-[min(60dvh,26rem)] overflow-y-auto px-2 pb-2 space-y-2">
                  {own.map((t) => {
                    const pr = getPriorityConfig(t.personal_priority || t.priority);
                    const p = pending[t.id];
                    return (
                      <li key={t.id} className={`rounded-xl border border-border/60 bg-background/60 p-3 flex items-center gap-3 ${p ? "opacity-60" : ""}`}>
                        <span className="w-1 self-stretch rounded-full shrink-0" style={{ backgroundColor: pr.color }} />
                        <button type="button" onClick={() => { setOpen(false); navigate(`/tasks/${t.id}`); }} className="flex-1 min-w-0 text-right">
                          <p className="text-sm font-semibold truncate"><InlineText text={t.title} /></p>
                          <p className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 text-brand-orange font-mono font-bold text-sm tabular-nums">
                              {p ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span className="w-1.5 h-1.5 rounded-full bg-brand-orange timer-pulse" />}
                              {formatTimer(elapsedOf(t, now))}
                            </span>
                            <span className="truncate">{pr.label}</span>
                          </p>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => setPauseTarget(t)}
                            disabled={!!p}
                            aria-label={`توقف ${t.title}`}
                            className="min-h-11 min-w-11 px-2.5 rounded-xl bg-warning-soft text-warning inline-flex items-center justify-center gap-1 text-xs font-semibold btn-press disabled:opacity-50"
                          >
                            <Pause className="w-4 h-4" /> <span className="hidden sm:inline">توقف</span>
                          </button>
                          <button
                            onClick={() => setFinishTarget(t)}
                            disabled={!!p}
                            aria-label={`پایان ${t.title}`}
                            className="min-h-11 min-w-11 px-2.5 rounded-xl bg-primary text-primary-foreground inline-flex items-center justify-center gap-1 text-xs font-semibold btn-press disabled:opacity-50"
                          >
                            <Check className="w-4 h-4" /> <span className="hidden sm:inline">پایان</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <button
                  onClick={openStartSheet}
                  className="w-full flex items-center justify-center gap-2 py-3 border-t border-border/60 text-sm font-semibold text-brand-orange hover:bg-muted/50 btn-press"
                >
                  <Plus className="w-4 h-4" /> شروع یک کار دیگر بدون توقف این‌ها
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <PauseReasonModal open={!!pauseTarget} onClose={() => setPauseTarget(null)} onSelect={handlePause} />

      {finishTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => setFinishTarget(null)}>
          <div className="bg-card text-card-foreground rounded-2xl p-6 max-w-sm w-full slide-up" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-2">تکمیل وظیفه</h3>
            <p className="text-sm text-muted-foreground mb-6">
              {count > 1 ? <>آیا از تکمیل «{finishTarget.title}» مطمئن هستید؟ بقیه کارها ادامه پیدا می‌کنند.</> : "آیا از تکمیل این وظیفه مطمئن هستید؟"}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setFinishTarget(null)} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium btn-press">انصراف</button>
              <button onClick={handleFinish} className="flex-1 py-3 rounded-xl bg-brand-orange text-white font-bold btn-press">تکمیل</button>
            </div>
          </div>
        </div>
      )}

      <StartWorkSheet
        open={showStart}
        onClose={() => setShowStart(false)}
        tasks={startable}
        onStart={startAnother}
        onCreateStart={async (title) => { await createAndStartTask(title, user); invalidate(); setShowStart(false); }}
        title="شروع یک کار دیگر"
        subtitle={count ? `${toFa(count)} کار در جریان است و متوقف نمی‌شود.` : ""}
      />
    </>
  );
}
