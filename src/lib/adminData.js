import { base44 } from "@/api/base44Client";

export function normalizeSearchText(text) {
  if (!text) return "";
  return String(text)
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\u064A/g, "\u06CC")
    .replace(/\u0643/g, "\u06A9")
    .replace(/\u0623/g, "\u0627")
    .replace(/\u0625/g, "\u0627")
    .replace(/\u0622/g, "\u0627")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function computePresence(employee, tasks = []) {
  const now = new Date();
  const lastLogin = employee.last_login_at ? new Date(employee.last_login_at) : null;
  const taskActivity = tasks
    .filter(t => t.assigned_to_id === employee.id || t.creator_id === employee.id)
    .map(t => t.updated_date || t.created_date)
    .filter(Boolean)
    .map(d => new Date(d))
    .sort((a, b) => b - a);
  const lastTaskActivity = taskActivity[0] || null;
  const candidates = [lastLogin, lastTaskActivity].filter(Boolean);
  const lastSeen = candidates.length > 0 ? new Date(Math.max(...candidates.map(d => d.getTime()))) : null;

  if (!lastSeen) {
    return { state: "unknown", label: "داده حضور موجود نیست", lastSeen: null, color: "text-muted-foreground", dot: "bg-slate-300" };
  }
  const diffMs = now - lastSeen;
  const diffMin = diffMs / 60000;
  if (diffMin < 90) return { state: "online", label: "آنلاین", lastSeen, color: "text-green-600", dot: "bg-green-500" };
  if (diffMin < 15) return { state: "recently_active", label: "فعالیت اخیر", lastSeen, color: "text-blue-600", dot: "bg-blue-500" };
  if (diffMin < 480) return { state: "away", label: "غایب", lastSeen, color: "text-yellow-600", dot: "bg-yellow-500" };
  return { state: "offline", label: "آفلاین", lastSeen, color: "text-muted-foreground", dot: "bg-slate-400" };
}

export function formatRelativeTime(date) {
  if (!date) return "—";
  const now = new Date();
  const diff = now - new Date(date);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "همین الان";
  if (min < 60) return `${min.toLocaleString("fa-IR")} دقیقه قبل`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr.toLocaleString("fa-IR")} ساعت قبل`;
  const days = Math.floor(hr / 24);
  if (days < 30) return `${days.toLocaleString("fa-IR")} روز قبل`;
  return new Date(date).toLocaleDateString("fa-IR");
}

export function findOrphanedTaskUsers(tasks, employees) {
  const empIds = new Set(employees.map(e => e.id));
  const orphaned = {};
  tasks.forEach(t => {
    if (t.assigned_to_id && !empIds.has(t.assigned_to_id)) {
      const key = t.assigned_to_id;
      if (!orphaned[key]) orphaned[key] = { id: key, name: t.assigned_to_name || "کاربر نامشخص", taskCount: 0 };
      orphaned[key].taskCount++;
    }
  });
  return Object.values(orphaned);
}

export async function fetchScopedTasks(user) {
  if (user.role === "super_admin" || user.role === "admin" || user.role === "viewer") {
    return await base44.entities.Task.list("-created_date", 2000);
  }
  const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
  const res = await base44.functions.invoke("employeeAuth", { action: "listEmployees", employee_id: session.employee_id });
  const subordinates = res.data?.employees || [];
  const targetIds = [...subordinates.map(u => u.id), user.id];
  const allTasks = await base44.entities.Task.list("-created_date", 500);
  return allTasks.filter(t => targetIds.includes(t.assigned_to_id) || t.creator_id === user.id);
}

export async function fetchScopedEmployees(user) {
  const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
  const res = await base44.functions.invoke("employeeAuth", { action: "listEmployees", employee_id: session.employee_id });
  return res.data?.employees || [];
}

export async function fetchActivityLogs(limit = 50) {
  return await base44.entities.ActivityLog.list("-created_date", limit);
}

export function getRangePresets() {
  const now = new Date();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayEnd = new Date(todayEnd); yesterdayEnd.setDate(yesterdayEnd.getDate() - 1);
  const week = new Date(today); week.setDate(week.getDate() - 7);
  const month = new Date(today); month.setDate(month.getDate() - 30);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  return [
    { value: "today", label: "امروز", start: today, end: todayEnd },
    { value: "yesterday", label: "دیروز", start: yesterday, end: yesterdayEnd },
    { value: "week", label: "۷ روز اخیر", start: week, end: todayEnd },
    { value: "month", label: "۳۰ روز اخیر", start: month, end: todayEnd },
    { value: "this_month", label: "این ماه", start: monthStart, end: todayEnd },
    { value: "last_month", label: "ماه قبل", start: lastMonthStart, end: lastMonthEnd },
  ];
}

export function computeKPIs(tasks, rangeStart, rangeEnd) {
  const now = new Date();
  const inRange = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d >= rangeStart && d <= rangeEnd;
  };
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const activeStatuses = ["To Do", "In Progress", "Paused", "Blocked", "Delayed"];
  const activeTasks = tasks.filter(t => activeStatuses.includes(t.status));
  const completedInRange = tasks.filter(t => t.status === "Done" && t.finished_at && inRange(t.finished_at));
  const overdue = tasks.filter(t => t.deadline && new Date(t.deadline) < now && t.status !== "Done");
  const blocked = tasks.filter(t => t.status === "Blocked");
  const paused = tasks.filter(t => t.status === "Paused");
  const noAssignee = activeTasks.filter(t => !t.assigned_to_id);
  const noDeadline = activeTasks.filter(t => !t.deadline);
  const deadlineToday = tasks.filter(t => t.deadline && t.status !== "Done" && new Date(t.deadline) >= todayStart && new Date(t.deadline) <= todayEnd);
  const totalActiveTime = tasks.reduce((s, t) => s + (t.actual_work_time || 0), 0);
  const totalPauseTime = tasks.reduce((s, t) => s + (t.pause_duration || 0), 0);
  const tasksWithDeadline = tasks.filter(t => t.deadline);
  const onTimeCompleted = completedInRange.filter(t => t.deadline && t.finished_at && new Date(t.finished_at) <= new Date(t.deadline));
  const onTimeRate = completedInRange.length > 0 ? Math.round(onTimeCompleted.length / completedInRange.length * 100) : 0;

  return {
    totalActive: activeTasks.length,
    inProgress: tasks.filter(t => t.status === "In Progress").length,
    completedInRange: completedInRange.length,
    overdue: overdue.length,
    blocked: blocked.length,
    paused: paused.length,
    noAssignee: noAssignee.length,
    noDeadline: noDeadline.length,
    deadlineToday: deadlineToday.length,
    totalActiveTime,
    totalPauseTime,
    onTimeRate,
    overdueTasks: overdue,
    blockedTasks: blocked,
    noAssigneeTasks: noAssignee,
    noDeadlineTasks: noDeadline,
    deadlineTodayTasks: deadlineToday,
  };
}

export function buildAttentionQueue(kpis) {
  const items = [];
  kpis.overdueTasks.forEach(t => items.push({ ...t, alertType: "overdue", severity: t.priority === "Critical" || t.priority === "Urgent" ? "critical" : "warning" }));
  kpis.blockedTasks.forEach(t => items.push({ ...t, alertType: "blocked", severity: "warning" }));
  kpis.noAssigneeTasks.forEach(t => items.push({ ...t, alertType: "no_assignee", severity: "info" }));
  kpis.noDeadlineTasks.forEach(t => items.push({ ...t, alertType: "no_deadline", severity: "info" }));
  return items.sort((a, b) => {
    const order = { critical: 0, warning: 1, info: 2 };
    return order[a.severity] - order[b.severity];
  });
}

export function computeEmployeeStats(tasks, employeeId) {
  const assignedTasks = tasks.filter(t => t.assigned_to_id === employeeId);
  const createdTasks = tasks.filter(t => t.creator_id === employeeId && t.assigned_to_id !== employeeId);
  const allRelated = tasks.filter(t => t.assigned_to_id === employeeId || t.creator_id === employeeId);
  const activeStatuses = ["To Do", "In Progress", "Paused", "Blocked", "Delayed"];
  return {
    total: assignedTasks.length,
    created: createdTasks.length,
    open: assignedTasks.filter(t => activeStatuses.includes(t.status)).length,
    inProgress: assignedTasks.filter(t => t.status === "In Progress").length,
    completed: assignedTasks.filter(t => t.status === "Done").length,
    overdue: assignedTasks.filter(t => t.deadline && new Date(t.deadline) < new Date() && t.status !== "Done").length,
    blocked: assignedTasks.filter(t => t.status === "Blocked").length,
    paused: assignedTasks.filter(t => t.status === "Paused").length,
    activeTime: assignedTasks.reduce((s, t) => s + (t.actual_work_time || 0), 0),
    pauseTime: assignedTasks.reduce((s, t) => s + (t.pause_duration || 0), 0),
    tasks: assignedTasks,
    createdTasks,
    allRelated,
  };
}