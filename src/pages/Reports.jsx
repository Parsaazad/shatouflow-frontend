import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import StatCard from "@/components/StatCard";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from "recharts";
import { ListTodo, CheckCircle, AlertTriangle, Clock, FileText, Loader2, Sparkles } from "lucide-react";
import { formatDuration, TASK_STATUSES, DEPARTMENTS, getDepartmentLabel, formatPersianDate } from "@/lib/constants";
import ReportGenerator from "@/components/reports/ReportGenerator";
import ReportHistory from "@/components/reports/ReportHistory";
import DailyWorkReport from "@/components/daily-work/DailyWorkReport";
import { Link } from "react-router-dom";

const STATUS_COLORS = { "To Do": "#94a3b8", "In Progress": "#3b82f6", "Paused": "#eab308", "Blocked": "#ef4444", "Done": "#22c55e", "Delayed": "#f97316" };

export default function Reports() {
  const { user } = useAuth();
  const isManager = user?.role === "manager" || user?.role === "super_admin" || user?.role === "admin";

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", "reports", user?.id, user?.role, user?.department],
    queryFn: async () => {
      if (user.role === "super_admin" || user.role === "admin") return await base44.entities.Task.list("-created_date", 300);
      if (user.role === "manager" && user.department) return await base44.entities.Task.filter({ department: user.department }, "-created_date", 300);
      if (user.role === "manager") return await base44.entities.Task.list("-created_date", 300);
      return await base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 100);
    },
    enabled: !!user,
  });

  const { data: summaries = [] } = useQuery({
    queryKey: ["weeklySummaries"],
    queryFn: () => base44.entities.WeeklySummary.list("-created_date", 10),
  });

  const stats = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
    return {
      total: tasks.length,
      completed: tasks.filter(t => t.status === "Done").length,
      delayed: tasks.filter(t => t.is_delayed || t.status === "Delayed").length,
      totalWork: tasks.reduce((s, t) => s + (t.actual_work_time || 0), 0),
      totalPause: tasks.reduce((s, t) => s + (t.pause_duration || 0), 0),
      productivityRate: 0,
    };
  }, [tasks]);

  stats.productivityRate = stats.totalWork + stats.totalPause > 0 ? Math.round(stats.totalWork / (stats.totalWork + stats.totalPause) * 100) : 0;

  const deptData = useMemo(() => DEPARTMENTS.map(d => ({ name: d.label, value: tasks.filter(t => t.department === d.value).length })).filter(d => d.value > 0), [tasks]);
  const statusData = useMemo(() => TASK_STATUSES.map(s => ({ name: s.label, value: tasks.filter(t => t.status === s.value).length, color: STATUS_COLORS[s.value] })).filter(d => d.value > 0), [tasks]);

  const trendData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      const dayTasks = tasks.filter(t => t.finished_at && new Date(t.finished_at) >= d && new Date(t.finished_at) < next);
      days.push({
        name: d.toLocaleDateString("fa-IR", { weekday: "short" }),
        completed: dayTasks.length,
        work: Math.round(dayTasks.reduce((s, t) => s + (t.actual_work_time || 0), 0) / 3600 * 10) / 10,
      });
    }
    return days;
  }, [tasks]);

  if (isLoading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-brand-blue-100 border-t-brand-orange rounded-full animate-spin" /></div>;

  return (
    <div className="p-3 sm:p-4">
      <div className="flex items-center justify-between mb-4 gap-2">
        <h1 className="text-lg sm:text-2xl font-bold shrink-0">گزارش‌ها و تحلیل‌ها</h1>
        {isManager && (
          <Link to="/report-agent" className="flex items-center gap-1.5 bg-brand-orange text-white px-3 sm:px-4 py-2 rounded-xl font-medium text-xs sm:text-sm btn-press shadow-md shrink-0">
            <Sparkles className="w-4 h-4" /> <span className="hidden sm:inline">دستیار گزارش‌گیر</span><span className="sm:hidden">گزارش‌گیر</span>
          </Link>
        )}
      </div>

      <ReportGenerator heading={isManager ? "گزارش HTML پرووایدر" : "گزارش کار من"} />
      {isManager && <ReportHistory />}

      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <StatCard icon={ListTodo} label="کل وظایف" value={stats.total.toLocaleString("fa-IR")} color="blue" />
        <StatCard icon={CheckCircle} label="تکمیل شده" value={stats.completed.toLocaleString("fa-IR")} color="green" />
        <StatCard icon={AlertTriangle} label="با تأخیر" value={stats.delayed.toLocaleString("fa-IR")} color="orange" />
        <StatCard icon={Clock} label="بهره‌وری" value={`${stats.productivityRate.toLocaleString("fa-IR")}٪`} color="purple" />
      </div>

      <DailyWorkReport />

      <div className="card-soft p-3 mb-4">
        <h2 className="font-bold text-sm mb-3">روند هفتگی تکمیل</h2>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} width={25} />
            <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
            <Line type="monotone" dataKey="completed" name="تکمیل" stroke="hsl(16, 100%, 55%)" strokeWidth={2.5} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {deptData.length > 0 && (
        <div className="card-soft p-3 mb-4">
          <h2 className="font-bold text-sm mb-3">وظایف بر اساس دپارتمان</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={deptData} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={70} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="value" name="تعداد" fill="hsl(222, 52%, 16%)" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {statusData.length > 0 && (
        <div className="card-soft p-3 mb-4">
          <h2 className="font-bold text-sm mb-3">توزیع وضعیت وظایف</h2>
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

      <div className="card-soft p-3 mb-4">
        <h2 className="font-bold text-sm mb-2">زمان‌ها</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] text-muted-foreground mb-1">کل زمان کار</p>
            <p className="font-bold text-lg">{formatDuration(stats.totalWork)}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-1">کل زمان توقف</p>
            <p className="font-bold text-lg">{formatDuration(stats.totalPause)}</p>
          </div>
        </div>
      </div>

      <h2 className="font-bold text-sm mb-2 flex items-center gap-2"><FileText className="w-4 h-4" /> گزارش‌های هفتگی</h2>
      {summaries.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4 bg-muted/30 rounded-xl">گزارش هفتگی‌ای ثبت نشده است</p>
      ) : (
        <div className="space-y-2">
          {summaries.map(s => (
            <div key={s.id} className="card-soft p-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium">{s.department ? getDepartmentLabel(s.department) : "سازمان"}</p>
                <span className="text-[11px] text-muted-foreground">{formatPersianDate(s.week_start)} - {formatPersianDate(s.week_end)}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{s.report_content}</p>
              <div className="flex items-center gap-3 mt-2 text-[11px]">
                <span className="text-green-600">تکمیل: {s.completed_tasks?.toLocaleString("fa-IR") || "۰"}</span>
                <span className="text-brand-orange">تأخیر: {s.delayed_tasks?.toLocaleString("fa-IR") || "۰"}</span>
                <span>بهره‌وری: {s.productivity_ratio?.toLocaleString("fa-IR") || "۰"}٪</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}