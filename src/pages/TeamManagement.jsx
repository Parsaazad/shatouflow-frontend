import React, { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { DEPARTMENTS, getDepartmentLabel } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import AddMemberModal from "@/components/AddMemberModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UserPlus, Users, Mail, ChevronLeft, Loader2, KeyRound, Copy, Check, Link as LinkIcon, ShieldCheck, Ban, Phone } from "lucide-react";

const STATUS_CONFIG = {
  active: { label: "فعال", bg: "bg-green-100", text: "text-green-700" },
  pending_approval: { label: "در انتظار تأیید", bg: "bg-yellow-100", text: "text-yellow-700" },
  suspended: { label: "تعلیق‌شده", bg: "bg-red-100", text: "text-red-700" },
};
const getStatusConfig = (s) => STATUS_CONFIG[s] || STATUS_CONFIG.active;

export default function TeamManagement() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [addSubordinateFor, setAddSubordinateFor] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetResult, setResetResult] = useState(null);
  const [linkTarget, setLinkTarget] = useState(null);
  const [copied, setCopied] = useState(false);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await base44.functions.invoke("employeeAuth", { action: "listEmployees", employee_id: user.id });
      return res.data?.employees || [];
    },
    enabled: !!user,
  });

  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  const { rootUsers, childrenMap } = useMemo(() => {
    const byManager = {};
    const roots = [];
    users.forEach(u => {
      if (u.manager_id && users.some(m => m.id === u.manager_id) && u.status !== "pending_approval") {
        if (!byManager[u.manager_id]) byManager[u.manager_id] = [];
        byManager[u.manager_id].push(u);
      } else {
        roots.push(u);
      }
    });
    return { rootUsers: roots, childrenMap: byManager };
  }, [users]);

  const getRoleLabel = (role) => {
    const labels = { super_admin: "مدیر ارشد", admin: "مدیر", manager: "مدیر", employee: "کارمند", user: "کارمند" };
    return labels[role] || "کارمند";
  };

  const getRoleColor = (role) => {
    const colors = { super_admin: "bg-purple-100 text-purple-700", admin: "bg-purple-100 text-purple-700", manager: "bg-blue-100 text-blue-700", employee: "bg-slate-100 text-slate-700", user: "bg-slate-100 text-slate-700" };
    return colors[role] || "bg-slate-100 text-slate-700";
  };

  const handleAddSubordinate = (member) => {
    setAddSubordinateFor({ id: member.id, name: member.full_name });
    setShowAddModal(true);
  };

  const handleClose = () => {
    setShowAddModal(false);
    setAddSubordinateFor(null);
  };

  const handleSaved = () => {
    queryClient.invalidateQueries({ queryKey: ["users"] });
  };

  const handleApprove = async (member) => {
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "approveEmployee",
        admin_employee_id: user.id,
        target_employee_id: member.id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    } catch (e) {
      alert(e.message || "خطا در تأیید حساب");
    }
  };

  const handleToggleSuspend = async (member) => {
    const action = member.status === "suspended" ? "approveEmployee" : "suspendEmployee";
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action,
        admin_employee_id: user.id,
        target_employee_id: member.id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    } catch (e) {
      alert(e.message || "خطا در تغییر وضعیت حساب");
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget) return;
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "resetPassword",
        admin_employee_id: user.id,
        target_employee_id: resetTarget.id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setResetResult({ name: resetTarget.full_name, password: res.data.default_password });
    } catch (e) {
      setResetResult({ error: e.message });
    }
  };

  const copyLink = (link) => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderMember = (member, depth = 0) => {
    const children = childrenMap[member.id] || [];
    const isSelf = member.id === user?.id;
    const loginLink = `${window.location.origin}/login?email=${encodeURIComponent(member.email)}`;

    return (
      <div key={member.id} style={{ marginRight: depth > 0 ? `${depth * 16}px` : "0" }}>
        <div className={`card-soft p-3 mb-2 ${depth > 0 ? "border-r-2 border-r-brand-orange/40" : ""}`}>
          <div className="flex items-start gap-3">
            <UserAvatar id={member.id} name={member.full_name} src={member.avatar_url} className="w-10 h-10 rounded-full bg-primary/15 text-primary text-sm font-bold ring-1 ring-primary/30" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-sm">{member.full_name}</h4>
                {isSelf && <span className="text-[10px] bg-brand-orange/10 text-brand-orange px-1.5 py-0.5 rounded">شما</span>}
                {member.must_change_password && (
                  <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">رمز تغییر نکرده</span>
                )}
                {member.status && member.status !== "active" && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${getStatusConfig(member.status).bg} ${getStatusConfig(member.status).text}`}>
                    {getStatusConfig(member.status).label}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {member.job_title || getRoleLabel(member.role)}
                {member.additional_role && ` • ${member.additional_role}`}
              </p>
              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${getRoleColor(member.role)}`}>
                  {getRoleLabel(member.role)}
                </span>
                {member.department && (
                  <span className="text-[10px] text-muted-foreground">
                    {getDepartmentLabel(member.department)}
                  </span>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1" dir="ltr">
                <Mail className="w-3 h-3" /> {member.email}
              </p>
              {member.mobile && (
                <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1" dir="ltr">
                  <Phone className="w-3 h-3" /> {member.mobile}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={() => handleAddSubordinate(member)}
              className="flex items-center gap-1 text-[11px] text-brand-orange font-medium btn-press"
            >
              <UserPlus className="w-3.5 h-3.5" /> افزودن زیرمجموعه
            </button>
            {isAdmin && !isSelf && member.status === "pending_approval" && (
              <button
                onClick={() => handleApprove(member)}
                className="flex items-center gap-1 text-[11px] text-green-600 font-medium btn-press"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> تأیید حساب
              </button>
            )}
            {isAdmin && !isSelf && member.status !== "pending_approval" && (
              <button
                onClick={() => handleToggleSuspend(member)}
                className={`flex items-center gap-1 text-[11px] font-medium btn-press ${member.status === "suspended" ? "text-green-600" : "text-red-500"}`}
              >
                {member.status === "suspended" ? <ShieldCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                {member.status === "suspended" ? "فعال‌سازی" : "تعلیق"}
              </button>
            )}
            {isAdmin && !isSelf && (
              <button
                onClick={() => { setResetTarget(member); setResetResult(null); }}
                className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium btn-press"
              >
                <KeyRound className="w-3.5 h-3.5" /> بازنشانی رمز
              </button>
            )}
            {isAdmin && (
              <button
                onClick={() => { setLinkTarget({ name: member.full_name, link: loginLink }); setCopied(false); }}
                className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium btn-press"
              >
                <LinkIcon className="w-3.5 h-3.5" /> لینک ورود
              </button>
            )}
          </div>
        </div>

        {children.length > 0 && (
          <div className="mr-3">
            {children.map(child => renderMember(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-brand-blue-100 border-t-brand-orange rounded-full animate-spin" /></div>;
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6 text-brand-blue" /> مدیریت تیم
        </h1>
        {isAdmin && (
          <button
            onClick={() => { setAddSubordinateFor(null); setShowAddModal(true); }}
            className="flex items-center gap-1.5 bg-brand-orange text-white px-3 py-2 rounded-xl font-medium text-sm btn-press shadow-md"
          >
            <UserPlus className="w-4 h-4" /> نیروی جدید
          </button>
        )}
      </div>

      {users.length === 0 ? (
        <div className="text-center py-16">
          <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">
            {isAdmin ? "هنوز نیرویی اضافه نشده" : "شما زیرمجموعه‌ای ندارید"}
          </p>
          {isAdmin && (
            <button
              onClick={() => { setAddSubordinateFor(null); setShowAddModal(true); }}
              className="mt-3 text-sm text-brand-orange font-medium"
            >
              افزودن اولین نیرو
            </button>
          )}
        </div>
      ) : (
        <div>
          {rootUsers.map(member => renderMember(member))}
        </div>
      )}

      <AddMemberModal
        open={showAddModal}
        onClose={handleClose}
        managerId={addSubordinateFor?.id}
        managerName={addSubordinateFor?.name}
        onSaved={handleSaved}
      />

      {/* Reset Password Dialog */}
      <Dialog open={!!resetTarget} onOpenChange={() => setResetTarget(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-brand-orange" />
              بازنشانی رمز عبور
            </DialogTitle>
          </DialogHeader>
          {resetTarget && !resetResult && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                آیا مطمئن هستید که می‌خواهید رمز عبور <strong>{resetTarget.full_name}</strong> را بازنشانی کنید؟
              </p>
              <p className="text-xs text-muted-foreground bg-amber-50 p-2 rounded-lg">
                رمز فعلی این شخص از کار می‌افتد. رمز موقت همین‌جا نشان داده می‌شود؛ آن را به خودش بدهید تا وارد شود و رمز تازه‌ای بگذارد.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setResetTarget(null)}>انصراف</Button>
                <Button className="flex-1 bg-brand-orange hover:bg-brand-orange-dark" onClick={handleResetPassword}>بازنشانی</Button>
              </div>
            </div>
          )}
          {resetResult && (
            <div className="space-y-3">
              {resetResult.error ? (
                <p className="text-sm text-destructive">{resetResult.error}</p>
              ) : (
                <>
                  <div className="text-center">
                    <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-2">
                      <Check className="w-7 h-7 text-green-600" />
                    </div>
                    <p className="text-sm font-medium">رمز عبور بازنشانی شد</p>
                  </div>
                  <div className="bg-brand-blue-50 rounded-xl p-3">
                    <p className="text-[11px] text-muted-foreground mb-1">رمز عبور جدید:</p>
                    <code className="text-sm font-mono bg-card text-card-foreground rounded-lg px-2 py-1.5 block" dir="ltr">{resetResult.password}</code>
                  </div>
                  <p className="text-[11px] text-muted-foreground text-center">این رمز را به <strong>{resetResult.name}</strong> اطلاع دهید.</p>
                </>
              )}
              <Button className="w-full" onClick={() => setResetTarget(null)}>بستن</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Login Link Dialog */}
      <Dialog open={!!linkTarget} onOpenChange={() => setLinkTarget(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LinkIcon className="w-5 h-5 text-brand-orange" />
              لینک ورود {linkTarget?.name}
            </DialogTitle>
          </DialogHeader>
          {linkTarget && (
            <div className="space-y-3">
              <div className="bg-brand-blue-50 rounded-xl p-3">
                <p className="text-[11px] text-muted-foreground mb-1">لینک اختصاصی ورود:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[11px] bg-card text-card-foreground rounded-lg px-2 py-1.5 truncate" dir="ltr">{linkTarget.link}</code>
                  <Button size="icon" variant="outline" onClick={() => copyLink(linkTarget.link)} className="shrink-0 h-8 w-8">
                    {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                این لینک را به کاربر بدهید. ایمیل او به‌صورت خودکار در صفحه ورود پر می‌شود.
              </p>
              <Button className="w-full" onClick={() => setLinkTarget(null)}>بستن</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}