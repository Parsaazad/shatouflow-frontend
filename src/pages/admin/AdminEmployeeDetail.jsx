import React, { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import EditWorkInfoModal from "@/components/team-tasks/EditWorkInfoModal";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import { fetchScopedTasks, fetchScopedEmployees, computeEmployeeStats, computePresence, formatRelativeTime } from "@/lib/adminData";
import { LoadingState, EmptyState, KpiCard } from "@/components/admin/StateMessages";
import UserAvatar from "@/components/UserAvatar";
import { getDepartmentLabel, formatDuration, formatPersianDate, formatPersianDateTime, getStatusConfig, getPriorityConfig, PAUSE_REASONS } from "@/lib/constants";
import { ListTodo, CheckCircle, AlertTriangle, AlertOctagon, Clock, Pause, Play, ArrowRight, FileText, Activity, UserPlus, Pencil, KeyRound } from "lucide-react";

const TABS = [
  { value: "tasks", label: "وظایف واگذارشده" },
  { value: "created", label: "وظایف ایجادشده" },
  { value: "time", label: "زمان و فعالیت" },
  { value: "blockers", label: "موانع و تأخیرها" },
];

export default function AdminEmployeeDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("tasks");
  const [showEditInfo, setShowEditInfo] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["admin", "tasks", user?.id, user?.role],
    queryFn: () => fetchScopedTasks(user),
    enabled: !!user,
  });
  const { data: employees = [] } = useQuery({
    queryKey: ["admin", "employees", user?.id],
    queryFn: () => fetchScopedEmployees(user),
    enabled: !!user,
  });
  const { data: logs = [] } = useQuery({
    queryKey: ["admin", "emp-activity", id],
    queryFn: async () => {
      const all = await base44.entities.ActivityLog.list("-created_date", 100);
      return all.filter(l => l.user_id === id);
    },
    enabled: !!id,
  });

  const employee = employees.find(e => e.id === id);
  const stats = useMemo(() => computeEmployeeStats(tasks, id), [tasks, id]);
  const presence = useMemo(() => employee ? computePresence(employee, tasks) : null, [employee, tasks]);
  const empTasks = stats.tasks;
  const createdTasks = stats.createdTasks || [];
  const pauseReasons = useMemo(() => {
    const byReason = {};
    empTasks.forEach(t => (t.pause_reasons || []).forEach(r => { byReason[r] = (byReason[r] || 0) + 1; }));
    return PAUSE_REASONS.map(r => ({ ...r, count: byReason[r.value] || 0 })).filter(r => r.count > 0);
  }, [empTasks]);

  if (isLoading) return <LoadingState label="در حال بارگذاری..." />;
  if (!employee) return <EmptyState title="کارمند یافت نشد" message="این کارمند در scope شما وجود ندارد یا حذف شده است." cta={<Link to="/admin/employees" className="mt-2 px-4 py-2 rounded-xl bg-brand-orange text-white text-sm">بازگشت به فهرست</Link>} />;

  const faNum = (n) => n.toLocaleString("fa-IR");
  const canEditInfo = ["admin", "super_admin"].includes(user?.role) || (user?.role === "manager" && employee.manager_id === user?.id);
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const accessLabel = {
    super_admin: "مدیر ارشد",
    admin: "مدیر کل",
    manager: "مدیر",
    viewer: "ناظر",
    user: "کارمند",
  }[employee.role] || employee.role || "کارمند";

  const handleResetPassword = async () => {
    setResetting(true);
    setResetError("");
    setResetPassword("");
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "resetPassword",
        admin_employee_id: user.id,
        target_employee_id: employee.id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setResetPassword(res.data?.default_password || "");
    } catch (e) {
      setResetError(e.message || "بازنشانی رمز انجام نشد.");
    }
    setResetting(false);
  };

  return (
    <div className="space-y-4">
      <Link to="/admin/employees" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground btn-press w-fit">
        <ArrowRight className="w-4 h-4" /> بازگشت به کارکنان
      </Link>

      <div className="card-soft p-4">
        <div className="flex items-start gap-4">
          <UserAvatar id={employee.id} name={employee.full_name} src={employee.avatar_url} className="w-16 h-16 rounded-full border-2 border-border bg-brand-blue-50 text-brand-blue text-lg font-bold" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg lg:text-xl font-bold truncate">{employee.full_name}</h1>
              {presence && <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${presence.dot}`} title={presence.label} />}
            </div>
            <p className="text-sm text-muted-foreground">{employee.job_title || "—"}</p>
            {employee.job_scope && <p className="text-[11px] text-muted-foreground/80 mt-0.5">حیطه شغلی: {employee.job_scope}</p>}
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-blue-50 text-brand-blue">{getDepartmentLabel(employee.department) || employee.department}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">سطح دسترسی: {accessLabel}</span>
              {!employee.is_active && <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-50 text-red-600">غیرفعال</span>}
              {employee.status === "pending_approval" && <span className="text-[11px] px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-600">در انتظار تأیید</span>}
            </div>
            {presence && (
              <p className={`text-[11px] mt-1.5 flex items-center gap-1 ${presence.color}`}>
                <Clock className="w-3 h-3" />
                {presence.label}{presence.lastSeen ? ` • آخرین فعالیت ${formatRelativeTime(presence.lastSeen)}` : ""}
              </p>
            )}
            {employee.last_login_at && (
              <p className="text-[10px] text-muted-foreground/60 mt-0.5">آخرین ورود: {formatPersianDateTime(employee.last_login_at)}</p>
            )}
          </div>
          {canEditInfo && (
            <button
              onClick={() => setShowEditInfo(true)}
              className="flex items-center gap-1.5 text-xs text-brand-blue bg-brand-blue-50 px-3 py-2 rounded-xl font-medium btn-press shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" /> ویرایش اطلاعات کاری
            </button>
          )}
        </div>
      </div>

      {isAdmin && user?.id !== employee.id && (
        <div className="card-soft p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">بازنشانی رمز عبور</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">بعد از بازنشانی، رمز جدید همین‌جا دیده می‌شود.</p>
            </div>
            <button
              type="button"
              onClick={handleResetPassword}
              disabled={resetting}
              className="flex items-center gap-1.5 text-xs text-brand-orange bg-brand-orange/10 px-3 py-2 rounded-xl font-medium btn-press shrink-0 disabled:opacity-60"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {resetting ? "در حال بازنشانی..." : "بازنشانی رمز"}
            </button>
          </div>
          {resetError && <p className="text-sm text-destructive">{resetError}</p>}
          {resetPassword && (
            <div className="bg-brand-blue-50 rounded-xl p-3">
              <p className="text-[11px] text-muted-foreground mb-1">رمز عبور {employee.full_name}:</p>
              <code className="text-sm font-mono bg-card text-card-foreground rounded-lg px-2 py-1.5 block" dir="ltr">{resetPassword}</code>
            </div>
          )}
        </div>
      )}

      <EditWorkInfoModal
        open={showEditInfo}
        onClose={() => setShowEditInfo(false)}
        target={employee}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["admin", "employees"] })}
      />

      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
        <KpiCard icon={ListTodo} label="باز" value={faNum(stats.open)} color="blue" />
        <KpiCard icon={Play} label="در حال انجام" value={faNum(stats.inProgress)} color="orange" />
        <KpiCard icon={CheckCircle} label="تکمیل" value={faNum(stats.completed)} color="green" />
        <KpiCard icon={AlertTriangle} label="تأخیر" value={faNum(stats.overdue)} color="red" />
        <KpiCard icon={AlertOctagon} label="مسدود" value={faNum(stats.blocked)} color="orange" />
        <KpiCard icon={Pause} label="متوقف" value={faNum(stats.paused)} color="yellow" />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="card-soft p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Clock className="w-3.5 h-3.5" /><span className="text-[11px]">زمان فعال ثبت‌شده</span></div>
          <p className="font-bold text-base">{formatDuration(stats.activeTime)}</p>
        </div>
        <div className="card-soft p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Pause className="w-3.5 h-3.5" /><span className="text-[11px]">زمان توقف ثبت‌شده</span></div>
          <p className="font-bold text-base">{formatDuration(stats.pauseTime)}</p>
        </div>
      </div>

      <div className="flex gap-1.5 border-b border-border/40 pb-px">
        {TABS.map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-colors ${tab === t.value ? "text-brand-orange border-b-2 border-brand-orange" : "text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "tasks" && (
        <div className="space-y-2">
          {empTasks.length === 0 ? (
            <EmptyState title="وظیفه‌ای ثبت نشده" message="هیچ وظیفه‌ای به این کارمند واگذار نشده است." />
          ) : (
            empTasks.slice(0, 30).map(t => {
              const st = getStatusConfig(t.status);
              const prio = getPriorityConfig(t.priority);
              return (
                <Link key={t.id} to={`/tasks/${t.id}`} className="card-soft p-3 flex items-center gap-3 hover:shadow-md transition-shadow btn-press block">
                  <div className={`w-2 h-2 rounded-full ${st.dot} shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${st.bg} ${st.text}`}>{st.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${prio.bg} ${prio.text}`}>{prio.label}</span>
                      {t.deadline && <span className="text-[10px] text-muted-foreground">{formatPersianDate(t.deadline)}</span>}
                    </div>
                  </div>
                  {t.actual_work_time > 0 && <span className="text-[10px] text-muted-foreground shrink-0">{formatDuration(t.actual_work_time)}</span>}
                </Link>
              );
            })
          )}
        </div>
      )}

      {tab === "created" && (
        <div className="space-y-2">
          {createdTasks.length === 0 ? (
            <EmptyState title="وظیفه‌ای ایجاد نشده" message="این کارمند هنوز وظیفه‌ای ایجاد نکرده است." />
          ) : (
            createdTasks.slice(0, 30).map(t => {
              const st = getStatusConfig(t.status);
              const prio = getPriorityConfig(t.priority);
              return (
                <Link key={t.id} to={`/tasks/${t.id}`} className="card-soft p-3 flex items-center gap-3 hover:shadow-md transition-shadow btn-press block">
                  <div className={`w-2 h-2 rounded-full ${st.dot} shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${st.bg} ${st.text}`}>{st.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${prio.bg} ${prio.text}`}>{prio.label}</span>
                      {t.assigned_to_name && <span className="text-[10px] text-muted-foreground">← {t.assigned_to_name}</span>}
                      {t.deadline && <span className="text-[10px] text-muted-foreground">{formatPersianDate(t.deadline)}</span>}
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      )}

      {tab === "time" && (
        <div>
          {logs.length === 0 ? (
            <EmptyState title="فعالیتی ثبت نشده" message="رویداد عملیاتی برای این کارمند ثبت نشده است." />
          ) : (
            <div className="card-soft p-3">
              <div className="space-y-1">
                {logs.slice(0, 30).map((log, i) => (
                  <div key={log.id || i} className="flex items-start gap-3 p-2 rounded-xl hover:bg-muted/50">
                    <div className="w-7 h-7 rounded-lg bg-muted/60 flex items-center justify-center shrink-0">
                      <Activity className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs">
                        <span className="text-muted-foreground">{log.action}</span>
                        {log.task_title && <span className="font-medium"> «{log.task_title}»</span>}
                      </p>
                      {log.details && <p className="text-[11px] text-muted-foreground/70 mt-0.5">{log.details}</p>}
                      <p className="text-[10px] text-muted-foreground/50 mt-0.5">{formatPersianDateTime(log.created_date)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "blockers" && (
        <div>
          {pauseReasons.length === 0 ? (
            <EmptyState title="مانعی ثبت نشده" message="برای این کارمند دلیل توقف یا مانعی ثبت نشده است." />
          ) : (
            <div className="space-y-2">
              {pauseReasons.map(r => (
                <div key={r.value} className="card-soft p-3 flex items-center justify-between">
                  <span className="text-sm font-medium">{r.label}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{faNum(r.count)} بار</span>
                </div>
              ))}
              <p className="text-[11px] text-muted-foreground/60 text-center mt-2">داده‌ها بر اساس دلایل توقف ثبت‌شده نمایش می‌شوند؛ بدون قضاوت یا نتیجه‌گیری رفتاری.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}