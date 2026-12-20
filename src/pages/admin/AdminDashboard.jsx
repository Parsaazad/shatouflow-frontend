import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { fetchScopedTasks, fetchScopedEmployees, fetchActivityLogs, getRangePresets, computeKPIs, buildAttentionQueue, computePresence } from "@/lib/adminData";
import DateRangeBar from "@/components/admin/DateRangeBar";
import { KpiCard, LoadingState, EmptyState } from "@/components/admin/StateMessages";
import ActivityFeed from "@/components/admin/ActivityFeed";
import NeedsAttention from "@/components/admin/NeedsAttention";
import { formatDuration, getDepartmentLabel, TASK_STATUSES } from "@/lib/constants";
import { ListTodo, Play, CheckCircle, AlertTriangle, Pause, AlertOctagon, UserX, CalendarX, Clock, Timer, TrendingUp, Users, Activity } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const STATUS_COLORS = { "To Do": "#94a3b8", "In Progress": "#3b82f6", "Paused": "#eab308", "Blocked": "#ef4444", "Done": "#22c55e", "Delayed": "#f97316" };

export default function AdminDashboard() {
  const { user } = useAuth();
  const [range, setRange] = useState(getRangePresets()[0]);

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
  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ["admin", "activity", range.value],
    queryFn: () => fetchActivityLogs(40),
    enabled: !!user,
  });

  const kpis = useMemo(() => computeKPIs(tasks, range.start, range.end), [tasks, range]);
  const attentionQueue = useMemo(() => buildAttentionQueue(kpis), [kpis]);
  const presenceStats = useMemo(() => {
    const states = { online: 0, recently_active: 0, away: 0, offline: 0, unknown: 0 };
    employees.forEach(emp => {
      const p = computePresence(emp, tasks);
      states[p.state] = (states[p.state] || 0) + 1;
    });
    return states;
  }, [employees, tasks]);

  const statusData = useMemo(() =>
    TASK_STATUSES.map(s => ({ name: s.label, value: tasks.filter(t => t.status === s.value).length, color: STATUS_COLORS[s.value] })).filter(d => d.value > 0),
    [tasks]);

  const workloadData = useMemo(() => {
    const byEmp = {};
    tasks.filter(t => t.status !== "Done").forEach(t => {
      const name = t.assigned_to_name || "نامشخص";
      if (!byEmp[name]) byEmp[name] = { name: name.split(" ")[0], count: 0, time: 0 };
      byEmp[name].count++;
      byEmp[name].time += (t.actual_work_time || 0);
    });
    return Object.values(byEmp).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [tasks]);

  if (isLoading) return <LoadingState label="در حال بارگذاری داشبورد..." />;

  const faNum = (n) => n.toLocaleString("fa-IR");

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold">داشبورد مدیریت</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {range.label} • به‌روزرسانی: {new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </div>

      <DateRangeBar range={range} setRange={setRange} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        <KpiCard icon={ListTodo} label="وظایف فعال" value={faNum(kpis.totalActive)} color="blue" to="/admin/tasks" />
        <KpiCard icon={Play} label="در حال انجام" value={faNum(kpis.inProgress)} color="orange" />
        <KpiCard icon={CheckCircle} label="تکمیل در بازه" value={faNum(kpis.completedInRange)} color="green" />
        <KpiCard icon={AlertTriangle} label="تأخیر" value={faNum(kpis.overdue)} color="red" to="/admin/alerts" />
        <KpiCard icon={AlertOctagon} label="مسدود" value={faNum(kpis.blocked)} color="orange" />
        <KpiCard icon={Pause} label="متوقف" value={faNum(kpis.paused)} color="yellow" />
        <KpiCard icon={UserX} label="بدون مسئول" value={faNum(kpis.noAssignee)} color="gray" tooltip="تسک فعال بدون مسئول" />
        <KpiCard icon={CalendarX} label="بدون ددلاین" value={faNum(kpis.noDeadline)} color="purple" tooltip="تسک فعال بدون ددلاین" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="card-soft p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Clock className="w-3.5 h-3.5" /><span className="text-[11px]">زمان فعال</span></div>
          <p className="font-bold text-base">{formatDuration(kpis.totalActiveTime)}</p>
        </div>
        <div className="card-soft p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Pause className="w-3.5 h-3.5" /><span className="text-[11px]">زمان توقف</span></div>
          <p className="font-bold text-base">{formatDuration(kpis.totalPauseTime)}</p>
        </div>
        <div className="card-soft p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><TrendingUp className="w-3.5 h-3.5" /><span className="text-[11px]">تکمیل به‌موقع</span></div>
          <p className="font-bold text-base">{faNum(kpis.onTimeRate)}٪</p>
        </div>
        <div className="card-soft p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Users className="w-3.5 h-3.5" /><span className="text-[11px]">کارکنان</span></div>
          <p className="font-bold text-base">{faNum(employees.length)}</p>
          <p className="text-[10px] text-green-600 mt-0.5">{faNum(presenceStats.online + presenceStats.recently_active)} فعال</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <NeedsAttention items={attentionQueue} />
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-brand-orange" />
            <h3 className="font-bold text-sm">فید فعالیت اخیر</h3>
          </div>
          <ActivityFeed logs={logs} loading={logsLoading} />
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="card-soft p-4"><EmptyState title="داده‌ای ثبت نشده" message="هنوز وظیفه‌ای در بازه可见 شما ثبت نشده است." /></div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {workloadData.length > 0 && (
            <div className="card-soft p-3 lg:p-4">
              <h3 className="font-bold text-sm mb-3">بار کاری کارمندان</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={workloadData}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} width={25} />
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="count" name="وظایف باز" fill="hsl(16, 100%, 55%)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {statusData.length > 0 && (
            <div className="card-soft p-3 lg:p-4">
              <h3 className="font-bold text-sm mb-3">وضعیت وظایف</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75}>
                    {statusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-2 justify-center">
                {statusData.map((s, i) => (
                  <span key={i} className="flex items-center gap-1 text-[11px]">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name} ({faNum(s.value)})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}