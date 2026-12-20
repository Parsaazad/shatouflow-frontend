import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Play, AlertOctagon, Zap, AlertTriangle, Activity, Eye } from "lucide-react";
import { formatDuration, getDepartmentLabel, getPriorityConfig, getStatusConfig } from "@/lib/constants";

export default function Transparency() {
  const { user } = useAuth();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", "transparency", user?.id, user?.role, user?.department],
    queryFn: async () => {
      if (user.role === "super_admin" || user.role === "admin") return await base44.entities.Task.list("-created_date", 300);
      if (user.role === "manager" && user.department) return await base44.entities.Task.filter({ department: user.department }, "-created_date", 300);
      if (user.role === "manager") return await base44.entities.Task.list("-created_date", 300);
      return await base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 100);
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  const activeWorkers = useMemo(() => tasks.filter(t => t.status === "In Progress"), [tasks]);
  const blockedTasks = useMemo(() => tasks.filter(t => t.status === "Blocked"), [tasks]);
  const urgentTasks = useMemo(() => {
    return tasks.filter(t => {
      const p = t.personal_priority || t.priority;
      return (p === "Urgent" || p === "Critical") && t.status !== "Done";
    });
  }, [tasks]);
  const delayedTasks = useMemo(() => tasks.filter(t => t.status === "Delayed"), [tasks]);

  const overloaded = useMemo(() => {
    const byEmp = {};
    tasks.forEach(t => {
      if (t.status === "Done") return;
      const id = t.assigned_to_id;
      if (!byEmp[id]) byEmp[id] = { name: t.assigned_to_name || "نامشخص", id, active: 0, highPriority: 0, pauses: 0, work: 0 };
      if (t.status === "In Progress" || t.status === "Paused" || t.status === "To Do" || t.status === "Delayed") byEmp[id].active++;
      const p = t.personal_priority || t.priority;
      if (p === "High" || p === "Urgent" || p === "Critical") byEmp[id].highPriority++;
      byEmp[id].pauses += t.pause_count || 0;
      byEmp[id].work += t.actual_work_time || 0;
    });
    return Object.values(byEmp).filter(e => e.active > 3 || e.highPriority > 2 || e.pauses > 4).sort((a, b) => b.active - a.active);
  }, [tasks]);

  if (isLoading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-brand-blue-100 border-t-brand-orange rounded-full animate-spin" /></div>;

  return (
    <div className="p-4">
      <div className="flex items-center gap-2 mb-1">
        <Eye className="w-5 h-5 text-brand-blue" />
        <h1 className="text-2xl font-bold">مرکز شفافیت</h1>
      </div>
      <div className="flex items-center gap-1.5 mb-4">
        <div className="w-2 h-2 rounded-full bg-green-500 timer-pulse" />
        <span className="text-xs text-muted-foreground">به‌روزرسانی زنده • {new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        <div className="card-soft p-2.5 text-center">
          <Play className="w-4 h-4 text-brand-orange mx-auto mb-1" />
          <p className="font-bold text-lg">{activeWorkers.length.toLocaleString("fa-IR")}</p>
          <p className="text-[10px] text-muted-foreground">در حال کار</p>
        </div>
        <div className="card-soft p-2.5 text-center">
          <AlertOctagon className="w-4 h-4 text-red-500 mx-auto mb-1" />
          <p className="font-bold text-lg">{blockedTasks.length.toLocaleString("fa-IR")}</p>
          <p className="text-[10px] text-muted-foreground">مسدود</p>
        </div>
        <div className="card-soft p-2.5 text-center">
          <Zap className="w-4 h-4 text-purple-500 mx-auto mb-1" />
          <p className="font-bold text-lg">{urgentTasks.length.toLocaleString("fa-IR")}</p>
          <p className="text-[10px] text-muted-foreground">فوری</p>
        </div>
        <div className="card-soft p-2.5 text-center">
          <AlertTriangle className="w-4 h-4 text-brand-orange mx-auto mb-1" />
          <p className="font-bold text-lg">{delayedTasks.length.toLocaleString("fa-IR")}</p>
          <p className="text-[10px] text-muted-foreground">با تأخیر</p>
        </div>
      </div>

      <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><Activity className="w-4 h-4 text-brand-orange" /> در حال کار الان</h2>
      {activeWorkers.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-3 bg-muted/30 rounded-xl mb-4">کسی در حال کار نیست</p>
      ) : (
        <div className="space-y-2 mb-4">
          {activeWorkers.map(t => {
            const elapsed = t.timer_started_at ? Math.floor((Date.now() - new Date(t.timer_started_at).getTime()) / 1000) + (t.actual_work_time || 0) : t.actual_work_time || 0;
            const priority = getPriorityConfig(t.personal_priority || t.priority);
            return (
              <Link to={`/tasks/${t.id}`} key={t.id} className="card-soft p-3 flex items-center gap-3 btn-press">
                <div className="w-2 h-2 rounded-full bg-brand-orange timer-pulse shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.assigned_to_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{t.title}</p>
                </div>
                <div className="text-left shrink-0">
                  <p className="font-mono font-bold text-sm text-brand-orange">{formatDuration(elapsed)}</p>
                  {t.department && <p className="text-[10px] text-muted-foreground">{getDepartmentLabel(t.department)}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {overloaded.length > 0 && (
        <>
          <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-brand-orange" /> خطر بار اضافی</h2>
          <div className="space-y-2 mb-4">
            {overloaded.map(e => (
              <div key={e.id} className="card-soft p-3 border-r-4 border-brand-orange">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{e.name}</p>
                  <span className="text-xs bg-brand-orange-50 text-brand-orange px-2 py-0.5 rounded-full font-medium">{e.active.toLocaleString("fa-IR")} وظیفه فعال</span>
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                  <span>اولویت بالا: {e.highPriority.toLocaleString("fa-IR")}</span>
                  <span>توقف: {e.pauses.toLocaleString("fa-IR")}</span>
                  <span>کار: {formatDuration(e.work)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {blockedTasks.length > 0 && (
        <>
          <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><AlertOctagon className="w-4 h-4 text-red-500" /> وظایف مسدود</h2>
          <div className="space-y-2 mb-4">
            {blockedTasks.slice(0, 5).map(t => (
              <Link to={`/tasks/${t.id}`} key={t.id} className="card-soft p-3 border-r-4 border-red-400 btn-press">
                <p className="text-sm font-medium truncate">{t.title}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{t.assigned_to_name} — {t.blocker_notes}</p>
              </Link>
            ))}
          </div>
        </>
      )}

      {urgentTasks.length > 0 && (
        <>
          <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><Zap className="w-4 h-4 text-purple-500" /> وظایف فوری</h2>
          <div className="space-y-2 mb-4">
            {urgentTasks.slice(0, 5).map(t => {
              const priority = getPriorityConfig(t.personal_priority || t.priority);
              const status = getStatusConfig(t.status);
              return (
                <Link to={`/tasks/${t.id}`} key={t.id} className="card-soft p-3 btn-press">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: priority.color }} />
                    <p className="text-sm font-medium truncate flex-1">{t.title}</p>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${status.bg} ${status.text}`}>{status.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{t.assigned_to_name} — {getDepartmentLabel(t.department)}</p>
                </Link>
              );
            })}
          </div>
        </>
      )}

      {delayedTasks.length > 0 && (
        <>
          <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-brand-orange" /> وظایف با تأخیر</h2>
          <div className="space-y-2">
            {delayedTasks.slice(0, 5).map(t => (
              <Link to={`/tasks/${t.id}`} key={t.id} className="card-soft p-3 border-r-4 border-brand-orange btn-press">
                <p className="text-sm font-medium truncate">{t.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t.assigned_to_name} — ددلاین: {t.deadline ? new Date(t.deadline).toLocaleDateString("fa-IR", { month: "short", day: "numeric" }) : "—"}</p>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}