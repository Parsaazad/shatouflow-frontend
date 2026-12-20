import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UserPlus, X, Search, Loader2, Users, Clock,
  UserCheck, Shield, Eye, FileInput, PenTool,
} from "lucide-react";
import { COLLABORATOR_ROLES, getRoleConfig } from "@/lib/collaboratorConstants";
import { formatPersianDateTime } from "@/lib/constants";
import { useToast } from "@/components/ui/use-toast";
import ConfirmDialog from "@/components/ConfirmDialog";
import UserAvatar from "@/components/UserAvatar";

const AVATAR_GRADIENTS = [
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-red-500",
  "from-purple-500 to-pink-600",
  "from-cyan-500 to-blue-600",
  "from-rose-500 to-pink-600",
];

const ROLE_ICONS = {
  contributor: UserCheck,
  data_collector: FileInput,
  reviewer: Shield,
  viewer: Eye,
};

export default function TaskCollaborators({ task, user, canManage }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [pendingRole, setPendingRole] = useState("contributor");
  const [pendingNote, setPendingNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [pendingRemove, setPendingRemove] = useState(null);

  const collabKey = ["taskCollaborators", task.id];

  const { data: collaborators = [], isLoading } = useQuery({
    queryKey: collabKey,
    queryFn: async () => {
      const list = await base44.entities.TaskCollaborator.filter(
        { task_id: task.id, status: "active" }, "-created_date", 50
      );
      return list || [];
    },
    enabled: !!task?.id,
    refetchInterval: 20000,
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["allEmployees", user?.id],
    queryFn: async () => {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "listAllEmployees",
        employee_id: user.id,
      });
      return res.data?.employees || [];
    },
    enabled: !!user?.id && showAdd,
    staleTime: 60000,
  });

  const updateCache = (updater) => {
    queryClient.setQueryData(collabKey, (old = []) => updater(old));
  };

  const existingIds = useMemo(() => {
    const ids = new Set(collaborators.map(c => c.user_id));
    if (task.assigned_to_id) ids.add(task.assigned_to_id);
    if (task.creator_id) ids.add(task.creator_id);
    if (user?.id) ids.add(user.id);
    return ids;
  }, [collaborators, task.assigned_to_id, task.creator_id, user?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users || []).filter(u => {
      if (existingIds.has(u.id)) return false;
      if (u.is_active === false) return false;
      if (!q) return true;
      return (
        (u.full_name || "").toLowerCase().includes(q) ||
        (u.department || "").toLowerCase().includes(q) ||
        (u.job_title || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, existingIds]);

  const resetAddPanel = () => {
    setSelectedUser(null);
    setPendingRole("contributor");
    setPendingNote("");
    setSearch("");
  };

  const handleSelectUser = (u) => {
    setSelectedUser(u);
    setPendingRole("contributor");
    setPendingNote("");
  };

  const handleConfirmAdd = async () => {
    if (!selectedUser) return;
    setAdding(true);
    const tempId = "temp-" + Date.now();
    const newCollab = {
      id: tempId,
      task_id: task.id,
      task_title: task.title,
      user_id: selectedUser.id,
      user_name: selectedUser.full_name,
      role: pendingRole,
      note: pendingNote,
      added_by: user.id,
      added_by_name: user.full_name,
      status: "active",
    };
    updateCache(old => [...old, newCollab]);
    try {
      const created = await base44.entities.TaskCollaborator.create({
        task_id: task.id,
        task_title: task.title,
        user_id: selectedUser.id,
        user_name: selectedUser.full_name,
        role: pendingRole,
        note: pendingNote,
        added_by: user.id,
        added_by_name: user.full_name,
        status: "active",
      });
      updateCache(old => old.map(c => c.id === tempId ? { ...newCollab, id: created.id } : c));
      try {
        await base44.entities.ActivityLog.create({
          action: "collaborator_added",
          task_id: task.id,
          task_title: task.title,
          user_id: user.id,
          user_name: user.full_name,
          details: `افزودن همکار: ${selectedUser.full_name} (${getRoleConfig(pendingRole).label})`,
          department: task.department || "",
        });
      } catch (_e) { /* non-critical */ }
      try {
        await base44.entities.Notification.create({
          user_id: selectedUser.id,
          title: "به یک تسک اضافه شدید",
          message: `${user.full_name} شما را به تسک «${task.title}» اضافه کرد`,
          type: "assignment",
          task_id: task.id,
          link: `/tasks/${task.id}`,
        });
      } catch (_e) { /* non-critical */ }
      toast({ title: `${selectedUser.full_name} به همکاران اضافه شد` });
      resetAddPanel();
    } catch (e) {
      updateCache(old => old.filter(c => c.id !== tempId));
      toast({
        variant: "destructive",
        title: "خطا در افزودن همکار",
        description: e?.message || "دوباره تلاش کنید",
      });
    }
    setAdding(false);
  };

  const handleRemove = async (collaborator) => {
    setPendingRemove(null);
    setRemoving(collaborator.id);
    updateCache(old => old.filter(c => c.id !== collaborator.id));
    try {
      await base44.entities.TaskCollaborator.update(collaborator.id, { status: "removed" });
      try {
        await base44.entities.ActivityLog.create({
          action: "collaborator_removed",
          task_id: task.id,
          task_title: task.title,
          user_id: user.id,
          user_name: user.full_name,
          details: `حذف همکار: ${collaborator.user_name}`,
          department: task.department || "",
        });
      } catch (_e) { /* non-critical */ }
    } catch (e) {
      updateCache(old => [...old, collaborator]);
      toast({
        variant: "destructive",
        title: "خطا در حذف همکار",
        description: "دوباره تلاش کنید",
      });
    }
    setRemoving(null);
  };

  const handleChangeRole = async (collaboratorId, newRole) => {
    const prev = collaborators.find(c => c.id === collaboratorId);
    if (!prev || prev.role === newRole) return;
    updateCache(old => old.map(c => c.id === collaboratorId ? { ...c, role: newRole } : c));
    try {
      await base44.entities.TaskCollaborator.update(collaboratorId, { role: newRole });
    } catch (e) {
      updateCache(old => old.map(c => c.id === collaboratorId ? { ...c, role: prev.role } : c));
      toast({ variant: "destructive", title: "خطا در تغییر نقش", description: "دوباره تلاش کنید" });
    }
  };

  const roleSummary = useMemo(() => {
    const counts = {};
    collaborators.forEach(c => { counts[c.role] = (counts[c.role] || 0) + 1; });
    return COLLABORATOR_ROLES
      .filter(r => counts[r.value])
      .map(r => ({ ...r, count: counts[r.value] }));
  }, [collaborators]);

  return (
    <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3.5 mb-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-brand-blue/10 flex items-center justify-center">
            <Users className="w-4 h-4 text-brand-blue" />
          </div>
          همکاران تسک
          {collaborators.length > 0 && (
            <span className="text-[10px] bg-brand-blue/10 text-brand-blue rounded-full px-2 py-0.5 font-medium">
              {collaborators.length.toLocaleString("fa-IR")}
            </span>
          )}
        </h3>
        {canManage && (
          <button
            onClick={() => { setShowAdd(v => !v); if (showAdd) resetAddPanel(); }}
            className={`flex items-center gap-1 text-xs px-3 py-2 rounded-lg btn-press font-medium touch-target transition-colors ${
              showAdd ? "bg-brand-blue text-white" : "text-brand-orange bg-brand-orange/10"
            }`}
            aria-expanded={showAdd}
          >
            {showAdd ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {showAdd ? "بستن" : "افزودن همکار"}
          </button>
        )}
      </div>

      {/* Role summary chips */}
      {roleSummary.length > 0 && !showAdd && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {roleSummary.map(r => (
            <span key={r.value} className={`text-[10px] px-2 py-1 rounded-full ${r.badge} font-medium flex items-center gap-1`}>
              {r.label}: {r.count.toLocaleString("fa-IR")}
            </span>
          ))}
        </div>
      )}

      {/* Add panel */}
      {showAdd && canManage && (
        <div className="mb-3 rounded-xl bg-muted/20 p-3 fade-in space-y-3">
          {/* Step 1: Search & Select */}
          {!selectedUser && (
            <>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="نام، واحد یا عنوان شغلی همکار را جستجو کنید..."
                  className="w-full h-11 bg-card rounded-xl pr-10 pl-3 text-sm border border-border/50 outline-none focus:ring-2 focus:ring-brand-orange/20"
                  autoFocus
                />
              </div>
              {loadingUsers ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {filtered.length > 0 ? (
                    filtered.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleSelectUser(u)}
                        className="w-full flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-card text-card-foreground border border-transparent hover:border-border/40 btn-press transition-all text-right"
                      >
                        <UserAvatar id={u.id} name={u.full_name} src={u.avatar_url} className="w-9 h-9 rounded-lg bg-brand-blue/10 text-brand-blue text-xs font-bold" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{u.full_name}</p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {u.department || "—"}{u.job_title ? ` • ${u.job_title}` : ""}
                          </p>
                        </div>
                        <UserPlus className="w-4 h-4 text-brand-orange shrink-0" />
                      </button>
                    ))
                  ) : (
                    <p className="text-center text-[11px] text-muted-foreground py-4">
                      {search.trim() ? "همکاری با این مشخصات یافت نشد" : "همکار دیگری برای افزودن موجود نیست"}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {/* Step 2: Configure & Confirm */}
          {selectedUser && (
            <div className="space-y-3 fade-in">
              {/* Selected user card */}
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-card text-card-foreground border-2 border-brand-orange/30">
                <UserAvatar id={selectedUser.id} name={selectedUser.full_name} src={selectedUser.avatar_url} className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-orange to-brand-orange-dark text-white text-sm font-bold" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{selectedUser.full_name}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {selectedUser.department || "—"}{selectedUser.job_title ? ` • ${selectedUser.job_title}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-error/10 hover:text-error transition-colors shrink-0"
                  title="تغییر انتخاب"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Role selection */}
              <div>
                <p className="text-[11px] font-medium text-muted-foreground mb-2">نقش در این تسک:</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {COLLABORATOR_ROLES.map(r => {
                    const Icon = ROLE_ICONS[r.value] || UserCheck;
                    const isActive = pendingRole === r.value;
                    return (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setPendingRole(r.value)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-medium btn-press transition-all border ${
                          isActive
                            ? `${r.badge} border-current/20 ring-1 ring-current/10`
                            : "bg-card border-border/40 text-muted-foreground"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{r.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-muted-foreground mt-1.5">
                  {getRoleConfig(pendingRole).description}
                </p>
              </div>

              {/* Optional note */}
              <div>
                <p className="text-[11px] font-medium text-muted-foreground mb-2">
                  توضیح برای همکار <span className="text-muted-foreground/60">(اختیاری)</span>:
                </p>
                <textarea
                  value={pendingNote}
                  onChange={e => setPendingNote(e.target.value)}
                  placeholder="مثلا: لطفاً بخش تحلیل را تا پنجشنبه آماده کنید..."
                  rows={2}
                  className="w-full text-xs bg-card text-card-foreground rounded-xl px-3 py-2 outline-none focus:ring-1 focus:ring-brand-orange/30 border border-border/40 resize-none"
                />
              </div>

              {/* Confirm button */}
              <button
                type="button"
                onClick={handleConfirmAdd}
                disabled={adding}
                className="w-full flex items-center justify-center gap-2 bg-brand-orange text-white py-3 rounded-xl btn-press font-bold text-sm disabled:opacity-50 touch-target"
              >
                {adding ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> در حال افزودن...</>
                ) : (
                  <><UserCheck className="w-4 h-4" /> تایید و افزودن به تسک</>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Collaborator list */}
      {isLoading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : collaborators.length > 0 ? (
        <div className="space-y-2">
          {collaborators.map((c, i) => {
            const role = getRoleConfig(c.role);
            const RoleIcon = ROLE_ICONS[c.role] || UserCheck;
            const gradient = AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length];
            return (
              <div key={c.id} className="flex items-center gap-2.5 rounded-xl bg-muted/20 p-2.5 card-hover">
                <UserAvatar id={c.user_id} name={c.user_name} className={`w-9 h-9 rounded-lg bg-gradient-to-br ${gradient} text-white text-xs font-bold`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{c.user_name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    {canManage ? (
                      <select
                        value={c.role}
                        onChange={e => handleChangeRole(c.id, e.target.value)}
                        className={`text-[9px] px-1.5 py-0.5 rounded-full ${role.badge} font-medium border-0 outline-none cursor-pointer`}
                      >
                        {COLLABORATOR_ROLES.map(r => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    ) : (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${role.badge} font-medium flex items-center gap-0.5`}>
                        <RoleIcon className="w-2.5 h-2.5" /> {role.label}
                      </span>
                    )}
                    {c.last_activity_at && (
                      <span className="text-[9px] text-muted-foreground flex items-center gap-0.5 shrink-0">
                        <Clock className="w-2.5 h-2.5" /> {formatPersianDateTime(c.last_activity_at)}
                      </span>
                    )}
                  </div>
                  {c.note && (
                    <p className="text-[10px] text-muted-foreground mt-1 truncate flex items-center gap-1">
                      <PenTool className="w-2.5 h-2.5 shrink-0" /> {c.note}
                    </p>
                  )}
                </div>
                {canManage && (
                  <button
                    onClick={() => setPendingRemove(c)}
                    disabled={removing === c.id}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-error/10 hover:text-error transition-colors shrink-0 disabled:opacity-50"
                  >
                    {removing === c.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        !showAdd && (
          <div className="text-center py-5">
            <div className="w-10 h-10 rounded-full bg-muted/40 flex items-center justify-center mx-auto mb-2">
              <Users className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-[11px] text-muted-foreground">
              همکاری به این تسک اضافه نشده است
            </p>
            {canManage && (
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                برای کارهای مشارکتی، همکاران خود را اضافه کنید
              </p>
            )}
          </div>
        )
      )}
      <ConfirmDialog
        open={!!pendingRemove}
        title="حذف همکار"
        message={`${pendingRemove?.user_name || "این همکار"} از این وظیفه حذف شود؟`}
        onConfirm={() => handleRemove(pendingRemove)}
        onCancel={() => setPendingRemove(null)}
      />
    </div>
  );
}