import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { fetchScopedTasks, fetchScopedEmployees, computeEmployeeStats, normalizeSearchText, computePresence, formatRelativeTime, findOrphanedTaskUsers } from "@/lib/adminData";
import { LoadingState, EmptyState, ErrorState } from "@/components/admin/StateMessages";
import UserAvatar from "@/components/UserAvatar";
import { getDepartmentLabel, DEPARTMENTS, ROLES, formatPersianDateTime } from "@/lib/constants";
import { Search, AlertTriangle, AlertOctagon, ListTodo, ChevronLeft, Filter, UserX, Clock } from "lucide-react";

const STATUS_FILTERS = [
  { value: "all", label: "همه" },
  { value: "active", label: "فعال" },
  { value: "pending", label: "در انتظار" },
  { value: "suspended", label: "معلق" },
  { value: "inactive", label: "غیرفعال" },
];

export default function AdminEmployees() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");

  const { data: tasks = [], isLoading: tasksLoading, error: tasksError, refetch } = useQuery({
    queryKey: ["admin", "tasks", user?.id, user?.role],
    queryFn: () => fetchScopedTasks(user),
    enabled: !!user,
  });
  const { data: employees = [], isLoading: empLoading, error: empError } = useQuery({
    queryKey: ["admin", "employees", user?.id],
    queryFn: () => fetchScopedEmployees(user),
    enabled: !!user,
    refetchInterval: 30000,
  });

  const enriched = useMemo(() => {
    return employees.map(emp => {
      const stats = computeEmployeeStats(tasks, emp.id);
      const presence = computePresence(emp, tasks);
      return { ...emp, stats, presence };
    });
  }, [employees, tasks]);

  const orphanedUsers = useMemo(() => findOrphanedTaskUsers(tasks, employees), [tasks, employees]);

  const filtered = useMemo(() => {
    const q = normalizeSearchText(search);
    let result = enriched.filter(e => {
      if (q) {
        const name = normalizeSearchText(e.full_name);
        const email = normalizeSearchText(e.email);
        const jobTitle = normalizeSearchText(e.job_title);
        const mobile = normalizeSearchText(e.mobile);
        if (!name.includes(q) && !email.includes(q) && !jobTitle.includes(q) && !mobile.includes(q)) return false;
      }
      if (deptFilter && e.department !== deptFilter) return false;
      if (statusFilter === "active" && !(e.is_active && e.status === "active")) return false;
      if (statusFilter === "pending" && e.status !== "pending_approval") return false;
      if (statusFilter === "suspended" && e.status !== "suspended") return false;
      if (statusFilter === "inactive" && e.is_active !== false) return false;
      return true;
    });
    result.sort((a, b) => {
      switch (sortBy) {
        case "open": return b.stats.open - a.stats.open;
        case "overdue": return b.stats.overdue - a.stats.overdue;
        case "completed": return b.stats.completed - a.stats.completed;
        case "last_seen": {
          const aT = a.presence.lastSeen ? new Date(a.presence.lastSeen).getTime() : 0;
          const bT = b.presence.lastSeen ? new Date(b.presence.lastSeen).getTime() : 0;
          return bT - aT;
        }
        default: return (a.full_name || "").localeCompare(b.full_name || "", "fa");
      }
    });
    return result;
  }, [enriched, search, deptFilter, statusFilter, sortBy]);

  if (tasksLoading || empLoading) return <LoadingState label="در حال بارگذاری کارکنان..." />;
  if (tasksError || empError) return <ErrorState onRetry={refetch} />;

  const faNum = (n) => n.toLocaleString("fa-IR");
  const roleLabel = (role) => {
    const map = { super_admin: "مدیر ارشد", admin: "مدیر کل", manager: "مدیر", viewer: "ناظر", user: "کارمند" };
    return map[role] || role;
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl lg:text-2xl font-bold">کارکنان</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          نمایش {faNum(filtered.length)} از {faNum(employees.length)} کاربر در scope شما
        </p>
      </div>

      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام، ایمیل، شماره موبایل یا عنوان شغلی..."
            className="w-full bg-muted/50 rounded-xl py-2.5 pr-10 pl-4 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-muted/50 rounded-xl px-3 py-2 text-sm outline-none border-0">
            {STATUS_FILTERS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} className="bg-muted/50 rounded-xl px-3 py-2 text-sm outline-none border-0">
            <option value="">همه واحدها</option>
            {DEPARTMENTS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
            <option value="شاتو">شاتو</option>
            <option value="مالی">مالی</option>
            <option value="مدیریت">مدیریت</option>
            <option value="مارکتینگ">مارکتینگ</option>
            <option value="سایر">سایر</option>
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="bg-muted/50 rounded-xl px-3 py-2 text-sm outline-none border-0">
            <option value="name">مرتب: نام</option>
            <option value="open">مرتب: وظایف باز</option>
            <option value="overdue">مرتب: تأخیر</option>
            <option value="completed">مرتب: تکمیل‌شده</option>
            <option value="last_seen">مرتب: آخرین فعالیت</option>
          </select>
          {(search || deptFilter || statusFilter !== "all") && (
            <button onClick={() => { setSearch(""); setDeptFilter(""); setStatusFilter("all"); }} className="px-3 py-2 rounded-xl bg-muted text-muted-foreground text-sm btn-press">بازنشانی</button>
          )}
        </div>
      </div>

      {orphanedUsers.length > 0 && (
        <div className="card-soft p-3 border-r-4 border-yellow-400">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-yellow-500" />
            <h3 className="font-bold text-sm">کاربران نیازمند بررسی ({faNum(orphanedUsers.length)})</h3>
          </div>
          <p className="text-[11px] text-muted-foreground mb-2">تسک‌هایی با مسئول ثبت‌شده که در فهرست کارکنان موجود نیستند. این داده‌ها حذف نشده‌اند؛ نیاز به اتصال پروفایل دارند.</p>
          <div className="flex flex-wrap gap-2">
            {orphanedUsers.map(o => (
              <div key={o.id} className="flex items-center gap-2 bg-yellow-50 rounded-lg px-3 py-1.5">
                <UserX className="w-3.5 h-3.5 text-yellow-600" />
                <span className="text-xs font-medium">{o.name}</span>
                <span className="text-[10px] text-muted-foreground">{faNum(o.taskCount)} تسک</span>
                <code className="text-[9px] text-muted-foreground/60" dir="ltr">{o.id.substring(0, 8)}...</code>
              </div>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="کارمندی یافت نشد" message="با فیلترهای فعلی کارمندی در scope شما وجود ندارد." />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {filtered.map(emp => {
            const s = emp.stats;
            const p = emp.presence;
            return (
              <Link key={emp.id} to={`/admin/employees/${emp.id}`} className="card-soft p-3 hover:shadow-md transition-shadow btn-press block">
                <div className="flex items-center gap-3 mb-2">
                  <UserAvatar id={emp.id} name={emp.full_name} src={emp.avatar_url} className="w-10 h-10 rounded-full border border-border bg-brand-blue-50 text-brand-blue text-xs font-bold" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-sm truncate">{emp.full_name}</p>
                      <span className={`w-2 h-2 rounded-full shrink-0 ${p.dot}`} title={p.label} />
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{emp.job_title || getDepartmentLabel(emp.department) || roleLabel(emp.role)}</p>
                    <p className="text-[10px] text-muted-foreground/60 flex items-center gap-1 mt-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {p.label}{p.lastSeen ? ` • ${formatRelativeTime(p.lastSeen)}` : ""}
                    </p>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-muted-foreground/40 shrink-0" />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <div className="text-center bg-muted/40 rounded-lg py-1.5">
                    <p className="font-bold text-sm text-brand-blue">{faNum(s.open)}</p>
                    <p className="text-[9px] text-muted-foreground">باز</p>
                  </div>
                  <div className="text-center bg-muted/40 rounded-lg py-1.5">
                    <p className="font-bold text-sm text-green-600">{faNum(s.completed)}</p>
                    <p className="text-[9px] text-muted-foreground">تکمیل</p>
                  </div>
                  <div className="text-center bg-muted/40 rounded-lg py-1.5">
                    <p className={`font-bold text-sm ${s.overdue > 0 ? "text-red-600" : "text-muted-foreground"}`}>{faNum(s.overdue)}</p>
                    <p className="text-[9px] text-muted-foreground">تأخیر</p>
                  </div>
                  <div className="text-center bg-muted/40 rounded-lg py-1.5">
                    <p className={`font-bold text-sm ${s.blocked > 0 ? "text-orange-600" : "text-muted-foreground"}`}>{faNum(s.blocked)}</p>
                    <p className="text-[9px] text-muted-foreground">مسدود</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">سطح دسترسی: {roleLabel(emp.role)}</span>
                  {s.created > 0 && <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600">{faNum(s.created)} ایجادشده</span>}
                  {!emp.is_active && <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-50 text-red-600">غیرفعال</span>}
                  {emp.status === "pending_approval" && <span className="text-[9px] px-1.5 py-0.5 rounded bg-yellow-50 text-yellow-600">در انتظار تأیید</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}