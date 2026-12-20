import React, { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44, crmApi } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { fetchUsers } from "@/lib/fetchUsers";
import TeamTaskRow from "@/components/team-tasks/TeamTaskRow";
import EditWorkInfoModal from "@/components/team-tasks/EditWorkInfoModal";
import { useUnreadComments } from "@/lib/useUnreadComments";
import { ListSkeleton } from "@/components/Skeletons";
import { ChevronRight, Pencil, MapPin, Briefcase, Building2, ShieldAlert, Clock3, Mic, Eye } from "lucide-react";
import { formatPersianDateTime, getRoleConfig } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import { getWorkspaceProfile } from "@/lib/workspaceProfile";
import ReportViewer from "@/components/reports/ReportViewer";
import { buildReportHtml } from "@/lib/printReport";
import DailyReportEntry from "@/components/daily-work/DailyReportEntry";

const TABS = [
  { value: "assigned", label: "مسئول انجام" },
  { value: "done", label: "انجام‌شده" },
  { value: "created", label: "محول‌کرده" },
  { value: "paused", label: "متوقف‌شده" },
];

export default function PersonProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("assigned");
  const [showEdit, setShowEdit] = useState(false);
  const [viewingDaily, setViewingDaily] = useState(false);

  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ["teamMembers", user?.id],
    queryFn: fetchUsers,
    enabled: !!user,
  });

  const target = members.find(m => m.id === id);

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ["personTasks", id],
    queryFn: async () => {
      const [assigned, created] = await Promise.all([
        base44.entities.Task.filter({ assigned_to_id: id }, "-created_date", 300),
        base44.entities.Task.filter({ creator_id: id }, "-created_date", 300),
      ]);
      const map = new Map();
      [...assigned, ...created].forEach(t => map.set(t.id, t));
      return [...map.values()].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    },
    enabled: !!target,
  });

  const tabTasks = useMemo(() => ({
    assigned: tasks.filter(t => t.assigned_to_id === id && t.status !== "Done"),
    done: tasks.filter(t => t.assigned_to_id === id && t.status === "Done"),
    created: tasks.filter(t => t.creator_id === id && t.assigned_to_id !== id),
    paused: tasks.filter(t => t.assigned_to_id === id && t.status === "Paused"),
  }), [tasks, id]);

  const unreadMap = useUnreadComments(user, tasks);
  const workspace = target ? getWorkspaceProfile(target) : null;

  const { data: followUps = [] } = useQuery({
    queryKey: ["follow-ups", "person", id],
    queryFn: () => crmApi.followUps("all"),
    enabled: Boolean(target && workspace?.showCrm),
  });
  const personFollows = (Array.isArray(followUps) ? followUps : []).filter((f) => f.assigned_to_id === id).slice(0, 6);

  const { data: dailyReports = [] } = useQuery({
    queryKey: ["daily-reports", id],
    queryFn: async () => {
      const rows = await base44.entities.DailyWorkReport.filter({ user_id: id }, "-report_date", 500);
      return (Array.isArray(rows) ? rows : []).filter((r) => r.status !== "archived");
    },
    enabled: Boolean(target),
  });

  const canEditInfo = user && target && (
    user.id === target.id ||
    user.role === "admin" || user.role === "super_admin" ||
    (user.role === "manager" && (target.manager_id === user.id || (target.department && target.department === user.department)))
  );

  if (membersLoading) {
    return <div className="p-4"><ListSkeleton count={3} /></div>;
  }

  if (!target) {
    return (
      <div className="p-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground btn-press mb-6">
          <ChevronRight className="w-4 h-4" /> بازگشت
        </button>
        <div className="text-center py-16">
          <ShieldAlert className="w-12 h-12 text-error mx-auto mb-3" />
          <p className="font-bold mb-1">دسترسی مجاز نیست</p>
          <p className="text-sm text-muted-foreground">این فرد در محدوده دسترسی شما قرار ندارد.</p>
        </div>
      </div>
    );
  }

  const role = getRoleConfig(target.role);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground btn-press">
          <ChevronRight className="w-4 h-4" /> بازگشت
        </button>
        {canEditInfo && (
          <button onClick={() => setShowEdit(true)} className="flex items-center gap-1.5 text-xs text-brand-blue bg-brand-blue-50 px-3 py-2 rounded-xl font-medium btn-press">
            <Pencil className="w-3.5 h-3.5" /> ویرایش اطلاعات کاری
          </button>
        )}
      </div>

      <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-4 mb-4 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <UserAvatar id={target.id} name={target.full_name} src={target.avatar_url} className="w-14 h-14 rounded-2xl bg-brand-blue text-white text-lg font-bold" />
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg truncate">{target.full_name}</h1>
            <p className="text-xs text-muted-foreground">{workspace?.headline || role.label}{target.is_active === false ? " · غیرفعال" : ""}</p>
            {workspace?.homeLead ? <p className="text-[11px] text-muted-foreground mt-1 leading-5">{workspace.homeLead}</p> : null}
          </div>
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${target.is_active === false ? "bg-slate-300" : "bg-success"}`} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{target.job_title || "—"}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{target.department || "—"}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{target.city || "شهر ثبت نشده"}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{target.job_scope || "حیطه شغلی ثبت نشده"}</span>
          </div>
        </div>
        {target.last_login_at && (
          <p className="text-[10px] text-muted-foreground mt-3 pt-2 border-t border-border/40">
            آخرین ورود: {formatPersianDateTime(target.last_login_at)}
          </p>
        )}
      </div>

      {workspace?.showCrm && (
        <section className="bg-card text-card-foreground rounded-2xl border border-border/60 p-4 mb-4 shadow-sm space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-2"><Clock3 className="w-4 h-4 text-primary" /> پیگیری‌های {target.full_name.split(" ")[0]}</h2>
          {!personFollows.length ? (
            <p className="text-xs text-muted-foreground">پیگیری بازی در صف این فرد نیست.</p>
          ) : personFollows.map((f) => (
            <Link key={f.id} to={f.customer_id ? `/customers/${f.customer_id}` : "/follow-ups"} className="block rounded-xl bg-muted/50 p-3">
              <p className="text-sm font-medium">{f.customer_name || f.title}</p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-5">{f.remaining || f.happened}</p>
            </Link>
          ))}
        </section>
      )}

      {!!dailyReports.length && (
        <section className="bg-card text-card-foreground rounded-2xl border border-border/60 p-4 mb-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-sm flex items-center gap-2"><Mic className="w-4 h-4 text-primary" /> گزارش کارهای روزانه</h2>
            <button
              type="button"
              onClick={() => setViewingDaily(true)}
              className="flex items-center gap-1 text-xs font-medium text-brand-blue bg-brand-blue-50 px-3 py-2 rounded-xl btn-press shrink-0"
            >
              <Eye className="w-3.5 h-3.5" /> مشاهده گزارش
            </button>
          </div>
          {dailyReports.map((r) => (
            <DailyReportEntry key={r.id} report={r} />
          ))}
        </section>
      )}

      <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-2 mb-3 -mx-4 px-4">
        {TABS.map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap btn-press transition-colors flex items-center gap-1.5 ${
              tab === t.value ? "bg-brand-orange text-white" : "bg-muted text-muted-foreground"
            }`}
          >
            {t.label}
            <span className={`text-[10px] font-bold px-1.5 rounded-full ${tab === t.value ? "bg-white/25" : "bg-border"}`}>
              {(tabTasks[t.value]?.length || 0).toLocaleString("fa-IR")}
            </span>
          </button>
        ))}
      </div>

      {tasksLoading ? (
        <ListSkeleton count={3} />
      ) : (tabTasks[tab] || []).length === 0 ? (
        <div className="text-center text-muted-foreground py-12">
          <p className="text-sm">وظیفه‌ای در این بخش وجود ندارد</p>
        </div>
      ) : (
        tabTasks[tab].map(t => <TeamTaskRow key={t.id} task={t} unreadCount={unreadMap[t.id] || 0} />)
      )}

      {viewingDaily && dailyReports.length > 0 && (
        <ReportViewer
          html={buildReportHtml(dailyReports[0], dailyReports)}
          title={`گزارش کار ${target.full_name || ""}`}
          downloadName={`گزارش-کار-${target.full_name || "روزانه"}.html`}
          onClose={() => setViewingDaily(false)}
        />
      )}

      <EditWorkInfoModal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        target={target}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["teamMembers"] })}
      />
    </div>
  );
}