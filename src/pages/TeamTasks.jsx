import React, { useState, useMemo } from "react";
import { useSearchParams, Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { fetchUsers } from "@/lib/fetchUsers";
import PersonFilter from "@/components/team-tasks/PersonFilter";
import FilterBar from "@/components/team-tasks/FilterBar";
import TeamTaskRow from "@/components/team-tasks/TeamTaskRow";
import DateRangeFilter from "@/components/team-tasks/DateRangeFilter";
import SavedFilters from "@/components/team-tasks/SavedFilters";
import { useUnreadComments } from "@/lib/useUnreadComments";
import { ListSkeleton } from "@/components/Skeletons";
import { Search, SlidersHorizontal, UserSearch } from "lucide-react";

const VIEWS = [
  { value: "team", label: "وظایف تیم" },
  { value: "my", label: "وظایف من" },
  { value: "created_by_me", label: "ایجادشده توسط من" },
  { value: "created_by_team", label: "ایجادشده توسط تیم" },
  { value: "done", label: "انجام‌شده" },
  { value: "delayed", label: "عقب‌افتاده" },
];

const RELATIONS = [
  { value: "all", label: "همه ارتباط‌ها" },
  { value: "assignee", label: "مسئول انجام" },
  { value: "creator", label: "ایجادکننده" },
];

export default function TeamTasks() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const view = searchParams.get("view") || "team";
  const person = searchParams.get("person") || null;
  const relation = searchParams.get("relation") || "all";
  const statusF = searchParams.get("status")?.split(",").filter(Boolean) || [];
  const priorityF = searchParams.get("priority")?.split(",").filter(Boolean) || [];
  const deptF = searchParams.get("dept")?.split(",").filter(Boolean) || [];
  const cityF = searchParams.get("city")?.split(",").filter(Boolean) || [];
  const jobScopeF = searchParams.get("job_scope")?.split(",").filter(Boolean) || [];
  const fromF = searchParams.get("from") || null;
  const toF = searchParams.get("to") || null;
  const unreadF = searchParams.get("unread") === "1";
  const pausedF = searchParams.get("paused") === "1";

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || (Array.isArray(value) && value.length === 0)) next.delete(key);
    else next.set(key, Array.isArray(value) ? value.join(",") : value);
    setSearchParams(next, { replace: true });
  };

  const isManagerRole = ["manager", "admin", "super_admin", "viewer"].includes(user?.role);
  const isAdminish = ["admin", "super_admin", "viewer"].includes(user?.role);

  const { data: members = [] } = useQuery({
    queryKey: ["teamMembers", user?.id],
    queryFn: fetchUsers,
    enabled: !!user && isManagerRole,
  });

  const memberIds = useMemo(() => members.map(m => m.id), [members]);
  const memberIdSet = useMemo(() => new Set(memberIds), [memberIds]);

  const cityOptions = useMemo(() => {
    const cities = [...new Set(members.map(m => m.city).filter(Boolean))].sort();
    return cities.map(c => ({ value: c, label: c }));
  }, [members]);

  const jobScopeOptions = useMemo(() => {
    const scopes = [...new Set(members.map(m => m.job_scope).filter(Boolean))].sort();
    return scopes.map(s => ({ value: s, label: s }));
  }, [members]);

  const cityUserIds = useMemo(() => {
    if (cityF.length === 0) return null;
    return new Set(members.filter(m => cityF.includes(m.city)).map(m => m.id));
  }, [cityF, members]);

  const jobScopeUserIds = useMemo(() => {
    if (jobScopeF.length === 0) return null;
    return new Set(members.filter(m => jobScopeF.includes(m.job_scope)).map(m => m.id));
  }, [jobScopeF, members]);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["teamTasks", user?.id, memberIds.join(",")],
    queryFn: async () => {
      const mergeUnique = (lists) => {
        const map = new Map();
        lists.flat().forEach(t => map.set(t.id, t));
        return [...map.values()].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
      };
      if (isAdminish) return await base44.entities.Task.list("-created_date", 500);
      // مدیر: فقط وظایف در محدوده تیم و دپارتمان خودش
      const queries = [
        base44.entities.Task.filter({ creator_id: user.id }, "-created_date", 200),
        base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 200),
      ];
      if (user.department) queries.push(base44.entities.Task.filter({ department: user.department }, "-created_date", 300));
      if (memberIds.length > 0) {
        queries.push(base44.entities.Task.filter({ assigned_to_id: { $in: memberIds } }, "-created_date", 300).catch(() => []));
        queries.push(base44.entities.Task.filter({ creator_id: { $in: memberIds } }, "-created_date", 300).catch(() => []));
      }
      const results = await Promise.all(queries);
      return mergeUnique(results);
    },
    enabled: !!user && isManagerRole && (isAdminish || members.length > 0),
  });

  const unreadMap = useUnreadComments(user, tasks);

  if (user && !isManagerRole) return <Navigate to="/tasks" replace />;

  const now = new Date();

  const matchesView = (t) => {
    switch (view) {
      case "my": return t.assigned_to_id === user.id;
      case "team": return t.assigned_to_id && t.assigned_to_id !== user.id && memberIdSet.has(t.assigned_to_id);
      case "created_by_me": return t.creator_id === user.id;
      case "created_by_team": return t.creator_id && t.creator_id !== user.id && memberIdSet.has(t.creator_id) && t.creator_id !== t.assigned_to_id;
      case "done": return t.status === "Done";
      case "delayed": return t.status === "Delayed" || (t.deadline && new Date(t.deadline) < now && t.status !== "Done");
      default: return true;
    }
  };

  const filtered = tasks.filter(t => {
    if (!matchesView(t)) return false;
    if (person) {
      if (relation === "assignee" && t.assigned_to_id !== person) return false;
      if (relation === "creator" && t.creator_id !== person) return false;
      if (relation === "all" && t.assigned_to_id !== person && t.creator_id !== person) return false;
    }
    if (statusF.length > 0 && !statusF.includes(t.status)) return false;
    if (priorityF.length > 0 && !priorityF.includes(t.personal_priority || t.priority)) return false;
    if (deptF.length > 0 && !deptF.includes(t.department)) return false;
    if (cityUserIds && !cityUserIds.has(t.assigned_to_id) && !cityUserIds.has(t.creator_id)) return false;
    if (jobScopeUserIds && !jobScopeUserIds.has(t.assigned_to_id) && !jobScopeUserIds.has(t.creator_id)) return false;
    if (unreadF && !(unreadMap[t.id] > 0)) return false;
    if (pausedF && !(t.pause_count > 0 || t.status === "Paused")) return false;
    if (fromF) {
      const start = new Date(fromF); start.setHours(0, 0, 0, 0);
      if (new Date(t.created_date) < start) return false;
    }
    if (toF) {
      const end = new Date(toF); end.setHours(23, 59, 59, 999);
      if (new Date(t.created_date) > end) return false;
    }
    if (search && !t.title?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const activeFilterCount = statusF.length + priorityF.length + deptF.length + cityF.length + jobScopeF.length + (fromF || toF ? 1 : 0) + (unreadF ? 1 : 0) + (pausedF ? 1 : 0);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-2xl font-bold">مرکز مدیریت تیم</h1>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl font-medium text-sm btn-press ${
            activeFilterCount > 0 ? "bg-brand-orange text-white" : "bg-muted text-muted-foreground"
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" /> فیلترها
          {activeFilterCount > 0 && (
            <span className="bg-card text-brand-orange text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
              {activeFilterCount.toLocaleString("fa-IR")}
            </span>
          )}
        </button>
      </div>

      <div className="flex gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <PersonFilter members={members} selectedId={person} onSelect={(id) => { setParam("person", id); if (!id) setParam("relation", null); }} />
        </div>
        {person && (
          <Link
            to={`/team/${person}/profile`}
            className="flex items-center gap-1.5 bg-brand-blue text-white px-3 py-2 rounded-xl text-sm font-medium btn-press shrink-0"
          >
            <UserSearch className="w-4 h-4" /> پروفایل کاری
          </Link>
        )}
      </div>

      {person && (
        <div className="flex gap-1.5 mb-3">
          {RELATIONS.map(r => (
            <button
              key={r.value}
              onClick={() => setParam("relation", r.value === "all" ? null : r.value)}
              className={`flex-1 py-2 rounded-xl text-xs font-medium btn-press transition-colors ${
                relation === r.value ? "bg-brand-blue text-white" : "bg-muted text-muted-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}

      {showFilters && (
        <div className="mb-3 space-y-2">
          <FilterBar
            statusF={statusF}
            priorityF={priorityF}
            deptF={deptF}
            cityF={cityF}
            jobScopeF={jobScopeF}
            cityOptions={cityOptions}
            jobScopeOptions={jobScopeOptions}
            onChange={(key, list) => setParam(key, list)}
            onClear={() => { setParam("status", null); setParam("priority", null); setParam("dept", null); setParam("city", null); setParam("job_scope", null); setParam("from", null); setParam("to", null); setParam("unread", null); setParam("paused", null); }}
          />
          <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 fade-in">
            <DateRangeFilter from={fromF} to={toF} onChange={(key, v) => setParam(key, v)} />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setParam("unread", unreadF ? null : "1")}
              className={`flex-1 py-2.5 rounded-xl text-xs font-medium btn-press transition-colors ${
                unreadF ? "bg-brand-orange text-white" : "bg-card border border-border/60 text-muted-foreground"
              }`}
            >
              پیام خوانده‌نشده
            </button>
            <button
              onClick={() => setParam("paused", pausedF ? null : "1")}
              className={`flex-1 py-2.5 rounded-xl text-xs font-medium btn-press transition-colors ${
                pausedF ? "bg-brand-orange text-white" : "bg-card border border-border/60 text-muted-foreground"
              }`}
            >
              دارای توقف
            </button>
          </div>
        </div>
      )}

      <SavedFilters
        currentParams={searchParams.toString()}
        hasActiveFilters={activeFilterCount > 0 || !!person || view !== "team"}
        onApply={(params) => setSearchParams(new URLSearchParams(params), { replace: true })}
      />

      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 mb-3 -mx-4 px-4">
        {VIEWS.map(v => (
          <button
            key={v.value}
            onClick={() => setParam("view", v.value === "team" ? null : v.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap btn-press transition-colors ${
              view === v.value ? "bg-brand-orange text-white" : "bg-muted text-muted-foreground"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="relative mb-3">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="جستجو در وظایف..."
          className="w-full bg-muted/50 rounded-xl py-2.5 pr-10 pl-4 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30"
        />
      </div>

      {isLoading ? (
        <ListSkeleton count={4} />
      ) : filtered.length === 0 ? (
        <div className="text-center text-muted-foreground py-12">
          <p className="text-sm">وظیفه‌ای با این فیلترها یافت نشد</p>
        </div>
      ) : (
        <>
          <p className="text-[11px] text-muted-foreground mb-2">{filtered.length.toLocaleString("fa-IR")} وظیفه</p>
          {filtered.map(t => <TeamTaskRow key={t.id} task={t} unreadCount={unreadMap[t.id] || 0} />)}
        </>
      )}
    </div>
  );
}