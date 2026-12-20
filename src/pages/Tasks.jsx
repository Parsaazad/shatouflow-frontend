import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import TaskCard from "@/components/TaskCard";
import TaskBoard from "@/components/TaskBoard";
import TaskFormModal from "@/components/TaskFormModal";
import TaskTemplateModal from "@/components/TaskTemplateModal";
import PauseReasonModal from "@/components/PauseReasonModal";
import FolderFilter from "@/components/FolderFilter";
import { useTaskActions } from "@/lib/useTaskActions";
import { startTask, resumeTask, pauseTask, finishTask, reportBlocker, queueTask } from "@/lib/taskActions";
import { Search, Plus, Calendar as CalendarIcon, LayoutGrid, LayoutList, Columns3, Users } from "lucide-react";
import { ListSkeleton } from "@/components/Skeletons";

const FILTERS = [
  { value: "all", label: "همه" },
  { value: "assigned", label: "وظایف تعیین‌شده" },
  { value: "created", label: "ایجادشده توسط من" },
  { value: "today", label: "امروز" },
  { value: "active", label: "در حال انجام" },
  { value: "priority", label: "اولویت بالا" },
  { value: "paused", label: "متوقف" },
  { value: "delayed", label: "با تأخیر" },
  { value: "blocked", label: "مسدود" },
  { value: "done", label: "تکمیل شده" },
];

const VIEW_KEY = "shatouflow.tasks.view";

export default function Tasks() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState(searchParams.get("filter") || "all");
  const [showForm, setShowForm] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [activeFolder, setActiveFolder] = useState(null);
  const [defaultAssignee, setDefaultAssignee] = useState(null);
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "board" ? "board" : "list";
    } catch {
      return "list";
    }
  });
  const ta = useTaskActions();

  const isManager = user?.role === "manager" || user?.role === "super_admin" || user?.role === "admin" || user?.role === "viewer";
  const isBoard = viewMode === "board";

  useEffect(() => {
    if (searchParams.get("create") === "true") {
      setShowForm(true);
      searchParams.delete("create");
      setSearchParams(searchParams, { replace: true });
    }
    const assigneeId = searchParams.get("assignee");
    if (assigneeId) setDefaultAssignee(assigneeId);
    const filter = searchParams.get("filter");
    if (filter) setActiveFilter(filter);
  }, [searchParams]);

  const setView = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_KEY, mode);
    } catch {
      /* ignore quota */
    }
  };

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", "list", user?.id, user?.role, user?.department],
    queryFn: async () => {
      const mergeUnique = (lists) => {
        const map = new Map();
        lists.flat().forEach(t => map.set(t.id, t));
        return [...map.values()].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
      };
      if (user.role === "super_admin") return await base44.entities.Task.list("-created_date", 200);
      if (user.role === "manager" && user.department) {
        const [dept, created] = await Promise.all([
          base44.entities.Task.filter({ department: user.department }, "-created_date", 200),
          base44.entities.Task.filter({ creator_id: user.id }, "-created_date", 100),
        ]);
        return mergeUnique([dept, created]);
      }
      if (user.role === "manager") return await base44.entities.Task.list("-created_date", 200);
      const [mine, created, collabRows] = await Promise.all([
        base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 100),
        base44.entities.Task.filter({ creator_id: user.id }, "-created_date", 100),
        base44.entities.TaskCollaborator.filter({ user_id: user.id, status: "active" }, "-created_date", 100),
      ]);
      const collabIds = [...new Set((collabRows || []).map((c) => c.task_id).filter(Boolean))];
      const collabTasks = collabIds.length
        ? await base44.entities.Task.filter({ id: { $in: collabIds } }, "-created_date", 100)
        : [];
      return mergeUnique([mine, created, collabTasks]);
    },
    enabled: !!user,
    staleTime: 20_000,
  });

  const folderCounts = useMemo(() => {
    const counts = {};
    tasks.forEach(t => {
      if (t.folder_id) counts[t.folder_id] = (counts[t.folder_id] || 0) + 1;
    });
    return counts;
  }, [tasks]);

  const filtered = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today); todayEnd.setHours(23, 59, 59, 999);
    return tasks.filter(t => {
      if (activeFolder && t.folder_id !== activeFolder) return false;
      if (search && !t.title?.toLowerCase().includes(search.toLowerCase())) return false;
      switch (activeFilter) {
        case "assigned": return t.assigned_to_id === user?.id && t.creator_id && t.creator_id !== user?.id;
        case "created": return t.creator_id === user?.id && t.assigned_to_id !== user?.id;
        case "today": return t.deadline && new Date(t.deadline) >= today && new Date(t.deadline) <= todayEnd && t.status !== "Done";
        case "active": return t.status === "In Progress";
        case "paused": return t.status === "Paused";
        case "priority": { const p = t.personal_priority || t.priority; return (p === "High" || p === "Urgent" || p === "Critical") && t.status !== "Done"; }
        case "delayed": return t.status === "Delayed" || t.is_delayed;
        case "blocked": return t.status === "Blocked";
        case "done": return t.status === "Done";
        default: return true;
      }
    });
  }, [tasks, activeFolder, search, activeFilter, user?.id]);

  const inflightMoves = useRef(new Map());
  const [moveEpoch, setMoveEpoch] = useState(0);

  useEffect(() => {
    if (!inflightMoves.current.size) return;
    let changed = false;
    for (const [id, status] of [...inflightMoves.current]) {
      const task = tasks.find((t) => String(t.id) === String(id));
      if (task?.status === status) {
        inflightMoves.current.delete(id);
        inflightMoves.current.delete(String(id));
        changed = true;
      }
    }
    if (changed) setMoveEpoch((n) => n + 1);
  }, [tasks]);

  const boardTasks = useMemo(() => {
    if (!inflightMoves.current.size) return filtered;
    return filtered.map((t) => {
      const status = inflightMoves.current.get(t.id) || inflightMoves.current.get(String(t.id));
      return status && t.status !== status ? { ...t, status } : t;
    });
  }, [filtered, moveEpoch]);

  const patchTask = useCallback((taskId, data) => {
    queryClient.setQueriesData({ queryKey: ["tasks"] }, (old) => {
      if (!Array.isArray(old)) return old;
      return old.map((t) => (String(t.id) === String(taskId) ? { ...t, ...data } : t));
    });
  }, [queryClient]);

  const moveTask = useCallback(async (task, destStatus) => {
    if (!task || task.status === destStatus) return task;
    const previous = task.status;
    inflightMoves.current.set(task.id, destStatus);
    inflightMoves.current.set(String(task.id), destStatus);
    setMoveEpoch((n) => n + 1);
    patchTask(task.id, { status: destStatus });
    try {
      let updated = null;
      if (destStatus === "To Do") updated = await queueTask(task.id, user);
      else if (destStatus === "In Progress") {
        updated = previous === "Paused"
          ? await resumeTask(task.id, user)
          : await startTask(task.id, user);
      } else if (destStatus === "Paused") updated = await pauseTask(task.id, "Other", user);
      else if (destStatus === "Blocked") updated = await reportBlocker(task.id, "انتقال از برد", user);
      else if (destStatus === "Done") updated = await finishTask(task.id, user);
      if (updated) patchTask(task.id, updated);
      queryClient.invalidateQueries({ queryKey: ["activeTask"] });
      return updated;
    } catch (e) {
      inflightMoves.current.delete(task.id);
      inflightMoves.current.delete(String(task.id));
      setMoveEpoch((n) => n + 1);
      patchTask(task.id, { status: previous });
      throw e;
    }
  }, [patchTask, queryClient, user]);

  const quickCreate = useCallback(async (columnId, title) => {
    const created = await base44.entities.Task.create({
      title,
      assigned_to_id: user.id,
      assigned_to_name: user.full_name,
      creator_id: user.id,
      creator_name: user.full_name,
      department: user.department || "",
    });
    queryClient.setQueriesData({ queryKey: ["tasks"] }, (old) => {
      if (!Array.isArray(old)) return old;
      return [created, ...old.filter((t) => t.id !== created.id)];
    });
    if (columnId && columnId !== "To Do") {
      await moveTask(created, columnId);
    }
  }, [moveTask, queryClient, user]);

  return (
    <div className="flex flex-1 h-full min-h-0 overflow-hidden">
      <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden p-2 sm:p-3">
        <div className="flex items-center justify-between mb-2 sm:mb-3 gap-2 shrink-0">
          <h1 className="text-lg sm:text-2xl font-bold shrink-0">وظایف</h1>
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <div className="inline-flex items-center neu-inset rounded-2xl p-1 shrink-0" role="group" aria-label="نحوه نمایش وظایف">
              <button
                type="button"
                title="نمایش فهرستی"
                aria-pressed={viewMode === "list"}
                onClick={() => setView("list")}
                className={`min-h-9 min-w-9 rounded-xl inline-flex items-center justify-center btn-press ${
                  viewMode === "list" ? "neu-raised text-foreground" : "text-muted-foreground"
                }`}
              >
                <LayoutList className="w-4 h-4" />
              </button>
              <button
                type="button"
                title="نمایش برد"
                aria-pressed={viewMode === "board"}
                onClick={() => setView("board")}
                className={`min-h-9 min-w-9 rounded-xl inline-flex items-center justify-center btn-press ${
                  viewMode === "board" ? "neu-raised text-foreground" : "text-muted-foreground"
                }`}
              >
                <Columns3 className="w-4 h-4" />
              </button>
            </div>
            <FolderFilter activeFolder={activeFolder} onSelectFolder={setActiveFolder} taskCounts={folderCounts} />
            {isManager && (
              <Link to="/team-tasks" title="مرکز مدیریت تیم" className="min-h-9 min-w-9 sm:min-h-11 sm:min-w-11 rounded-2xl neu-raised text-foreground inline-flex items-center justify-center btn-press shrink-0">
                <Users className="w-5 h-5" />
              </Link>
            )}
            <Link to="/calendar" className="hidden sm:inline-flex min-h-11 min-w-11 rounded-2xl neu-raised text-foreground items-center justify-center btn-press shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </Link>
            <button onClick={() => setShowTemplates(true)} className="hidden sm:inline-flex min-h-11 items-center gap-1.5 neu-raised text-foreground px-3 rounded-2xl font-medium text-xs sm:text-sm btn-press shrink-0">
              <LayoutGrid className="w-4 h-4" /> قالب‌ها
            </button>
            <button onClick={() => setShowForm(true)} className="min-h-9 sm:min-h-11 inline-flex items-center gap-1.5 bg-primary text-primary-foreground px-3 sm:px-4 rounded-2xl font-medium text-xs sm:text-sm btn-press shrink-0">
              <Plus className="w-4 h-4" /> ایجاد وظیفه
            </button>
          </div>
        </div>

        <div className="relative mb-2 sm:mb-3 shrink-0">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="جستجو در وظایف..."
            className="w-full bg-background text-foreground rounded-2xl py-2 sm:py-3 pr-10 pl-4 text-sm outline-none shadow-inset focus:ring-2 focus:ring-primary/30"
          />
        </div>

        {isBoard ? (
          <div className="shrink-0 mb-2">
            <select
              value={activeFilter}
              onChange={(e) => {
                const value = e.target.value;
                setActiveFilter(value);
                setSearchParams(value === "all" ? {} : { filter: value }, { replace: true });
              }}
              className="sm:hidden w-full min-h-11 bg-card text-foreground rounded-xl py-2 px-3 text-base outline-none shadow-inset"
            >
              {FILTERS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
            <div className="hidden sm:flex gap-1.5 flex-wrap">
              {FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => { setActiveFilter(f.value); setSearchParams(f.value === "all" ? {} : { filter: f.value }, { replace: true }); }}
                  className={`px-3 min-h-11 rounded-2xl text-xs font-medium whitespace-nowrap btn-press ${activeFilter === f.value ? "bg-primary text-primary-foreground" : "neu-raised text-foreground"}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-2 mb-1 shrink-0 -mx-3 sm:-mx-4 px-3 sm:px-4">
            {FILTERS.map(f => (
              <button
                key={f.value}
                onClick={() => { setActiveFilter(f.value); setSearchParams(f.value === "all" ? {} : { filter: f.value }, { replace: true }); }}
                className={`px-3.5 min-h-11 rounded-2xl text-xs font-medium whitespace-nowrap btn-press transition-all duration-apple ease-apple ${activeFilter === f.value ? "bg-primary text-primary-foreground shadow-soft" : "neu-raised text-foreground"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <ListSkeleton count={4} />
        ) : isBoard ? (
          <div className="flex-1 min-h-0 overflow-hidden">
            <TaskBoard tasks={boardTasks} onMove={moveTask} onQuickCreate={quickCreate} />
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                <p className="text-sm">وظیفه‌ای یافت نشد</p>
              </div>
            ) : (
              filtered.map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)
            )}
          </div>
        )}

        <TaskFormModal
          open={showForm}
          onClose={() => { setShowForm(false); setDefaultAssignee(null); }}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ["tasks"] })}
          defaultAssignee={defaultAssignee}
        />

        <TaskTemplateModal
          open={showTemplates}
          onClose={() => setShowTemplates(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: ["tasks"] })}
        />

        <PauseReasonModal open={!!ta.pauseTarget} onClose={() => ta.setPauseTarget(null)} onSelect={ta.confirmPause} />
        {ta.finishTarget && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => ta.setFinishTarget(null)}>
            <div className="bg-background text-card-foreground rounded-2xl p-6 max-w-sm w-full shadow-lift" onClick={e => e.stopPropagation()}>
              <h3 className="font-bold text-lg mb-2">تکمیل وظیفه</h3>
              <p className="text-sm text-muted-foreground mb-6">آیا از تکمیل «{ta.finishTarget.title}» مطمئن هستید؟</p>
              <div className="flex gap-3">
                <button onClick={() => ta.setFinishTarget(null)} className="flex-1 min-h-11 py-3 rounded-2xl bg-muted text-foreground font-medium btn-press">انصراف</button>
                <button onClick={ta.confirmFinish} className="flex-1 min-h-11 py-3 rounded-2xl bg-primary text-primary-foreground font-bold btn-press">تکمیل</button>
              </div>
            </div>
          </div>
        )}
        {ta.startConflict && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => ta.setStartConflict(null)}>
            <div className="bg-background text-card-foreground rounded-2xl p-6 max-w-sm w-full shadow-lift" onClick={e => e.stopPropagation()}>
              <h3 className="font-bold text-lg mb-2">شروع وظیفه جدید</h3>
              <p className="text-sm text-muted-foreground mb-6">شما در حال انجام «{ta.startConflict.activeTask.title}» هستید. ادامه می‌دهید؟</p>
              <div className="flex gap-3">
                <button onClick={() => ta.setStartConflict(null)} className="flex-1 min-h-11 py-3 rounded-2xl bg-muted text-foreground font-medium btn-press">انصراف</button>
                <button onClick={ta.confirmStart} className="flex-1 min-h-11 py-3 rounded-2xl bg-primary text-primary-foreground font-bold btn-press">شروع جدید</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
