import React, { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Link } from "react-router-dom";
import StatCard from "@/components/StatCard";
import FilterChip from "@/components/FilterChip";
import EmployeeWorkloadCard from "@/components/EmployeeWorkloadCard";
import ManagerDailyWork from "@/components/daily-work/ManagerDailyWork";
import DailyReportEntry from "@/components/daily-work/DailyReportEntry";
import { toPlain } from "@/lib/workReportHtml";
import { ListTodo, Play, CheckCircle, AlertTriangle, Pause as PauseIcon, AlertOctagon, Users, UserCheck, Clock, Sparkles, Loader2, Filter, LayoutGrid, BarChart3 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { formatDuration, TASK_STATUSES, PAUSE_REASONS, DEPARTMENTS, getDepartmentLabel } from "@/lib/constants";

const STATUS_COLORS = { "To Do": "#94a3b8", "In Progress": "#3b82f6", "Paused": "#eab308", "Blocked": "#ef4444", "Done": "#22c55e", "Delayed": "#f97316" };

export default function ManagerDashboard() {
  const { user } = useAuth();
  const [insights, setInsights] = useState("");
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [viewMode, setViewMode] = useState("cards");

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", "dashboard", user?.id, user?.role, user?.department],
    queryFn: async () => {
      if (user.role === "super_admin" || user.role === "admin") return await base44.entities.Task.list("-created_date", 300);
      if (user.role === "manager") {
        const res = await base44.functions.invoke("employeeAuth", { action: "listEmployees", employee_id: user.id });
        const subordinates = res.data?.employees || [];
        const targetIds = [...subordinates.map(u => u.id), user.id];
        const allTasks = await base44.entities.Task.list("-created_date", 300);
        return allTasks.filter(t => targetIds.includes(t.assigned_to_id));
      }
      return await base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 100);
    },
    enabled: !!user,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => { const res = await base44.functions.invoke("employeeAuth", { action: "listEmployees", employee_id: user.id }); return res.data?.employees || []; },
  });

  const { data: teamDaily } = useQuery({
    queryKey: ["dailyWorkReport", "team", user?.id],
    queryFn: async () => {
      const res = await base44.functions.invoke("employeeAuth", { action: "listTeamWorkReports", employee_id: user.id });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data;
    },
    enabled: !!user,
  });
  const dailyReports = teamDaily?.reports || [];

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (deptFilter && t.department !== deptFilter) return false;
      return true;
    });
  }, [tasks, statusFilter, deptFilter]);

  const stats = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return {
      total: filteredTasks.length,
      active: filteredTasks.filter(t => t.status === "In Progress").length,
      completed: filteredTasks.filter(t => t.status === "Done" && t.finished_at && new Date(t.finished_at) >= today).length,
      delayed: filteredTasks.filter(t => t.status === "Delayed").length,
      paused: filteredTasks.filter(t => t.status === "Paused").length,
      blocked: filteredTasks.filter(t => t.status === "Blocked").length,
      totalWork: filteredTasks.reduce((s, t) => s + (t.actual_work_time || 0), 0),
      totalPause: filteredTasks.reduce((s, t) => s + (t.pause_duration || 0), 0),
      completionRate: filteredTasks.length > 0 ? Math.round(filteredTasks.filter(t => t.status === "Done").length / filteredTasks.length * 100) : 0,
    };
  }, [filteredTasks]);

  const employeesWithTasks = useMemo(() => {
    const byId = {};
    users.forEach(u => { byId[u.id] = { employee: u, tasks: [] }; });
    filteredTasks.forEach(t => {
      if (t.assigned_to_id && byId[t.assigned_to_id]) {
        byId[t.assigned_to_id].tasks.push(t);
      } else if (t.assigned_to_name && !t.assigned_to_id) {
        const key = `name-${t.assigned_to_name}`;
        if (!byId[key]) byId[key] = { employee: { full_name: t.assigned_to_name, id: key }, tasks: [] };
        byId[key].tasks.push(t);
      }
    });
    return Object.values(byId).filter(e => e.tasks.length > 0 || true).sort((a, b) => b.tasks.length - a.tasks.length);
  }, [filteredTasks, users]);

  const statusData = useMemo(() => TASK_STATUSES.map(s => ({ name: s.label, value: filteredTasks.filter(t => t.status === s.value).length, color: STATUS_COLORS[s.value] })).filter(d => d.value > 0), [filteredTasks]);

  const pauseData = useMemo(() => {
    const byReason = {};
    filteredTasks.forEach(t => (t.pause_reasons || []).forEach(r => { byReason[r] = (byReason[r] || 0) + 1; }));
    return PAUSE_REASONS.map(r => ({ name: r.label, count: byReason[r.value] || 0 })).filter(d => d.count > 0);
  }, [filteredTasks]);

  const activeWorkers = filteredTasks.filter(t => t.status === "In Progress");
  const hasFilters = !!statusFilter || !!deptFilter;

  const dailyDigest = dailyReports
    .map((report) => `- ${report.user_name}: ${toPlain(report.work_report_text).replace(/\s+/g, " ").trim()}`)
    .join("\n");

  useEffect(() => {
    if (!filteredTasks.length || !users.length) return;
    setInsightsLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const result = await base44.integrations.Core.InvokeLLM({
          prompt: `تو تحلیلگر عملیاتی هستی. این داده‌ها را تحلیل کن و به فارسی بده: اول خلاصهٔ کار روزانهٔ هر کسی که گزارش ثبت کرده، فقط از همان متن و بدون افزودن کار جدید؛ بعد ۳ بینش کلیدی و ۲ پیشنهاد بهبود، مختصر و کاربردی.

کل وظایف: ${stats.total}
در حال انجام: ${stats.active}
تکمیل شده: ${stats.completed}
با تأخیر: ${stats.delayed}
مسدود: ${stats.blocked}
متوقف: ${stats.paused}
کل زمان کار: ${Math.round(stats.totalWork / 3600)} ساعت
کل زمان توقف: ${Math.round(stats.totalPause / 3600)} ساعت
نرخ تکمیل: ${stats.completionRate}%
تعداد کارمندان: ${users.length}
بیشترین توقف: ${pauseData[0]?.name || "ندارد"} (${pauseData[0]?.count || 0} بار)

گزارش کارهای روزانهٔ ثبت‌شده:
${dailyDigest || "امروز کسی گزارش کار ثبت نکرده است."}`,
        });
        const text = typeof result === "string" ? result : (result?.response || result?.text || "");
        setInsights(typeof text === "string" ? text : "");
      } catch (e) { /* ignore */ }
      setInsightsLoading(false);
    }, 800);
    return () => clearTimeout(timeout);
  }, [filteredTasks, users, dailyDigest]);

  if (isLoading) return (
    <div className="p-4">
      <div className="skeleton h-8 w-48 mb-4" />
      <div className="grid grid-cols-3 gap-2.5 mb-4">
        {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-16 rounded-2xl" />)}
      </div>
      <div className="skeleton h-64 w-full rounded-2xl" />
    </div>
  );

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold mb-0.5">داشبورد مدیریت</h1>
          <p className="text-xs text-muted-foreground">{user?.department ? getDepartmentLabel(user.department) : "سازمان"} • {new Date().toLocaleDateString("fa-IR", { day: "numeric", month: "long" })}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Link to="/delegations" className="flex items-center gap-1.5 bg-brand-orange/10 text-brand-orange px-3 py-2 rounded-xl text-sm font-medium btn-press">
            <UserCheck className="w-4 h-4" /> ارجاع‌ها
          </Link>
          <Link to="/team" className="flex items-center gap-1.5 bg-brand-blue-50 text-brand-blue px-3 py-2 rounded-xl text-sm font-medium btn-press">
            <Users className="w-4 h-4" /> تیم
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mb-3">
        <StatCard icon={ListTodo} label="کل وظایف" value={stats.total.toLocaleString("fa-IR")} color="blue" />
        <StatCard icon={Play} label="در حال انجام" value={stats.active.toLocaleString("fa-IR")} color="orange" />
        <StatCard icon={CheckCircle} label="تکمیل امروز" value={stats.completed.toLocaleString("fa-IR")} color="green" />
        <StatCard icon={AlertTriangle} label="با تأخیر" value={stats.delayed.toLocaleString("fa-IR")} color="orange" />
        <StatCard icon={PauseIcon} label="متوقف" value={stats.paused.toLocaleString("fa-IR")} color="yellow" />
        <StatCard icon={AlertOctagon} label="مسدود" value={stats.blocked.toLocaleString("fa-IR")} color="red" />
      </div>

      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Clock className="w-3.5 h-3.5" /><span className="text-[11px]">کل کار</span></div>
          <p className="font-bold text-base">{formatDuration(stats.totalWork)}</p>
        </div>
        <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><PauseIcon className="w-3.5 h-3.5" /><span className="text-[11px]">کل توقف</span></div>
          <p className="font-bold text-base">{formatDuration(stats.totalPause)}</p>
        </div>
      </div>

      <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-2.5 mb-4 shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <FilterChip
            label="وضعیت"
            value={statusFilter}
            options={TASK_STATUSES.map(s => ({ value: s.value, label: s.label }))}
            onChange={setStatusFilter}
            icon={Filter}
            active={!!statusFilter}
          />
          <FilterChip
            label="دپارتمان"
            value={deptFilter}
            options={DEPARTMENTS.map(d => ({ value: d.value, label: d.label }))}
            onChange={setDeptFilter}
            active={!!deptFilter}
          />
          {hasFilters && (
            <button
              onClick={() => { setStatusFilter(""); setDeptFilter(""); }}
              className="text-xs text-error font-medium px-2 py-1.5 btn-press"
            >
              پاک کردن
            </button>
          )}
          <div className="flex items-center gap-1 bg-muted rounded-full p-0.5 mr-auto">
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-full btn-press ${viewMode === "cards" ? "bg-card shadow-sm text-brand-blue" : "text-muted-foreground"}`}
              aria-label="نمای کارت"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("charts")}
              className={`p-1.5 rounded-full btn-press ${viewMode === "charts" ? "bg-card shadow-sm text-brand-blue" : "text-muted-foreground"}`}
              aria-label="نمای نمودار"
            >
              <BarChart3 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <ManagerDailyWork />

      {activeWorkers.length > 0 && (
        <div className="mb-4">
          <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><Users className="w-4 h-4" /> در حال کار الان ({activeWorkers.length.toLocaleString("fa-IR")})</h2>
          <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-3 shadow-sm space-y-2">
            {activeWorkers.map(t => (
              <div key={t.id} className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-brand-orange timer-pulse shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.assigned_to_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{t.title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === "cards" ? (
        <div className="mb-4">
          <h2 className="font-bold text-sm mb-2">بار کاری کارمندان</h2>
          {employeesWithTasks.length === 0 ? (
            <div className="text-center py-8 bg-muted/30 rounded-2xl">
              <p className="text-sm text-muted-foreground">هیچ وظیفه‌ای با این فیلترها یافت نشد</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {employeesWithTasks.map(({ employee, tasks: empTasks }) => (
                <EmployeeWorkloadCard key={employee.id} employee={employee} tasks={empTasks} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {statusData.length > 0 && (
            <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-3 mb-4 shadow-sm">
              <h2 className="font-bold text-sm mb-3">وضعیت وظایف</h2>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70}>
                    {statusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-2 justify-center">
                {statusData.map((s, i) => (
                  <span key={i} className="flex items-center gap-1 text-[11px]">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name} ({s.value.toLocaleString("fa-IR")})
                  </span>
                ))}
              </div>
            </div>
          )}

          {pauseData.length > 0 && (
            <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-3 mb-4 shadow-sm">
              <h2 className="font-bold text-sm mb-3">تحلیل توقف‌ها</h2>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={pauseData} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="count" name="تعداد" fill="hsl(222, 52%, 16%)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-4 mb-4 shadow-sm">
        <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><Sparkles className="w-4 h-4 text-brand-orange" /> بینش هوش مصنوعی</h2>
        {insightsLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> در حال تحلیل...</div>
        ) : typeof insights === "string" && insights ? (
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{insights}</p>
        ) : (
          <p className="text-sm text-muted-foreground">در حال آماده‌سازی تحلیل...</p>
        )}
        <div className="mt-3 pt-3 border-t border-border/50 space-y-2">
          <p className="text-xs font-medium">خلاصهٔ گزارش روزانه</p>
          {dailyReports.length === 0 ? (
            <p className="text-sm text-muted-foreground">امروز هنوز کسی گزارش کار ثبت نکرده است.</p>
          ) : dailyReports.map((report) => (
            <DailyReportEntry key={report.id} report={report} name={report.user_name} />
          ))}
        </div>
      </div>
    </div>
  );
}