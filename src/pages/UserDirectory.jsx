import React, { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { UserCardSkeleton } from "@/components/Skeletons";
import { getRoleConfig } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import { Search, Plus, FolderPlus, Users, AlertCircle, X, Mail, Phone, Briefcase } from "lucide-react";
import TaskFormModal from "@/components/TaskFormModal";
import FolderCreateModal from "@/components/FolderCreateModal";

export default function UserDirectory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [taskAssignee, setTaskAssignee] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  // همه کاربران می‌توانند برای همکاران وظیفه ایجاد کنند
  const canAssign = true;

  const { data: users = [], isLoading, isError } = useQuery({
    queryKey: ["userDirectory", "all", user?.id],
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "listAllEmployees",
        employee_id: session.employee_id,
      });
      return (res.data?.employees || []).filter((u) => u.is_active !== false);
    },
    enabled: !!user?.id,
  });

  const filtered = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        u.full_name?.toLowerCase().includes(q) ||
        u.job_title?.toLowerCase().includes(q) ||
        u.department?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleCreateTask = (emp) => {
    setTaskAssignee(emp.id);
    setShowTaskForm(true);
  };

  const handleCreateFolder = () => {
    setShowFolderForm(true);
  };

  return (
    <div className="p-4">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-orange" />
            کاربران
          </h1>
          <p className="text-sm text-muted-foreground mt-1">تمامی افراد ثبت‌نام‌شده در سامانه</p>
        </div>
        {canAssign && (
          <button
            onClick={handleCreateFolder}
            className="flex items-center gap-1.5 bg-brand-blue-50 text-brand-blue px-3 py-2 rounded-xl text-sm font-medium btn-press shrink-0"
          >
            <FolderPlus className="w-4 h-4" />
            <span className="hidden sm:inline">پوشه</span>
          </button>
        )}
      </div>

      <div className="relative mb-4">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجوی نام، سمت یا واحد..."
          className="w-full h-12 pr-10 pl-4 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground btn-press"
            aria-label="پاک کردن جستجو"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isLoading ? (
        <>
          <UserCardSkeleton />
          <UserCardSkeleton />
          <UserCardSkeleton />
          <UserCardSkeleton />
        </>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="w-12 h-12 text-error mb-3 opacity-50" />
          <p className="text-sm text-muted-foreground mb-1">خطا در دریافت لیست کاربران</p>
          <p className="text-xs text-muted-foreground">لطفاً دوباره تلاش کنید</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Users className="w-12 h-12 text-muted-foreground mb-3 opacity-30" />
          <p className="text-sm text-muted-foreground">
            {search.trim() ? "نتیجه‌ای یافت نشد" : "کاربری برای نمایش وجود ندارد"}
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs text-muted-foreground mb-3">
            {filtered.length.toLocaleString("fa-IR")} کاربر
          </p>
          {filtered.map((emp) => {
            const roleCfg = getRoleConfig(emp.role);
            const inactive = emp.is_active === false;
            return (
              <div
                key={emp.id}
                className="flex items-center gap-3 bg-card text-card-foreground rounded-2xl border border-border/60 p-3 mb-2 shadow-sm"
              >
                <UserAvatar
                  id={emp.id}
                  name={emp.full_name}
                  src={emp.avatar_url}
                  className={`w-11 h-11 rounded-full text-sm font-bold ${inactive ? "bg-muted text-muted-foreground" : "bg-brand-blue text-white"}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold truncate">{emp.full_name}</p>
                    {inactive && (
                      <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-md shrink-0">
                        غیرفعال
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {[emp.job_title, emp.department].filter(Boolean).join(" · ") || roleCfg.label}
                  </p>
                </div>
                {canAssign && !inactive && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleCreateTask(emp)}
                      className="flex items-center gap-1 text-xs font-medium text-brand-orange bg-brand-orange-50 px-2.5 py-2 rounded-lg btn-press"
                      aria-label={`ایجاد وظیفه برای ${emp.full_name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">وظیفه</span>
                    </button>
                    <button
                      onClick={() => setSelectedUser(emp)}
                      className="flex items-center gap-1 text-xs font-medium text-brand-blue bg-brand-blue-50 px-2.5 py-2 rounded-lg btn-press"
                      aria-label={`مشاهده اطلاعات ${emp.full_name}`}
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* User Detail Bottom Sheet */}
      {selectedUser && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30" onClick={() => setSelectedUser(null)} />
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-card text-card-foreground rounded-t-3xl shadow-2xl slide-up max-h-[80vh] overflow-y-auto pb-safe">
            <div className="sticky top-0 bg-card text-card-foreground pt-3 pb-2 px-4">
              <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-3" />
              <button
                onClick={() => setSelectedUser(null)}
                className="absolute left-4 top-3 w-8 h-8 rounded-full bg-muted flex items-center justify-center btn-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4 pb-6">
              <div className="flex flex-col items-center text-center mb-4">
                <UserAvatar id={selectedUser.id} name={selectedUser.full_name} src={selectedUser.avatar_url} className="w-20 h-20 rounded-full bg-brand-blue text-white text-2xl font-bold mb-3" />
                <h2 className="text-lg font-bold">{selectedUser.full_name}</h2>
                <p className="text-sm text-muted-foreground">{[selectedUser.job_title, selectedUser.department].filter(Boolean).join(" · ") || getRoleConfig(selectedUser.role).label}</p>
                <span className="mt-2 text-[11px] bg-brand-blue-50 text-brand-blue px-3 py-1 rounded-full font-medium">
                  {getRoleConfig(selectedUser.role).label}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                {selectedUser.email && (
                  <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-3 py-2.5">
                    <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-sm truncate" dir="ltr">{selectedUser.email}</span>
                  </div>
                )}
                {selectedUser.mobile && (
                  <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-3 py-2.5">
                    <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-sm" dir="ltr">{selectedUser.mobile}</span>
                  </div>
                )}
                {selectedUser.department && (
                  <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-3 py-2.5">
                    <Briefcase className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-sm">{selectedUser.department}</span>
                  </div>
                )}
              </div>

              {canAssign && (
                <button
                  onClick={() => { handleCreateTask(selectedUser); setSelectedUser(null); }}
                  className="w-full flex items-center justify-center gap-2 bg-brand-orange text-white py-3 rounded-xl font-bold btn-press"
                >
                  <Plus className="w-5 h-5" />
                  ایجاد وظیفه برای {selectedUser.full_name.split(" ")[0]}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      <TaskFormModal
        open={showTaskForm}
        onClose={() => { setShowTaskForm(false); setTaskAssignee(null); }}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["tasks"] })}
        defaultAssignee={taskAssignee}
      />
      <FolderCreateModal
        open={showFolderForm}
        onClose={() => setShowFolderForm(false)}
      />
    </div>
  );
}