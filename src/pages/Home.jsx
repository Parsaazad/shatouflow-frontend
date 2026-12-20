import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44, crmApi } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import TaskCard from "@/components/TaskCard";
import StatCard from "@/components/StatCard";
import PauseReasonModal from "@/components/PauseReasonModal";
import LiveTeamActivity from "@/components/team/LiveTeamActivity";
import ActiveToday from "@/components/team/ActiveToday";
import TodayWorkSection from "@/components/daily-work/TodayWorkSection";
import StartWorkSheet from "@/components/StartWorkSheet";
import { useTaskActions } from "@/lib/useTaskActions";
import { ListTodo, Clock, CheckCircle, AlertTriangle, Pause as PauseIcon, AlertOctagon, Play, LayoutDashboard, Eye, Calendar as CalendarIcon, UserPlus, Mic, ClipboardList, Building2 } from "lucide-react";
import { getWorkspaceProfile } from "@/lib/workspaceProfile";
import { createAndStartTask } from "@/lib/taskActions";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "صبح بخیر";
  if (h < 17) return "ظهر بخیر";
  if (h < 21) return "عصر بخیر";
  return "شب بخیر";
}

function computeStats(tasks) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(today); todayEnd.setHours(23, 59, 59, 999);
  return {
    total: tasks.length,
    active: tasks.filter(t => t.status === "In Progress").length,
    completed: tasks.filter(t => t.status === "Done" && t.finished_at && new Date(t.finished_at) >= today).length,
    delayed: tasks.filter(t => t.status === "Delayed").length,
    paused: tasks.filter(t => t.status === "Paused").length,
    blocked: tasks.filter(t => t.status === "Blocked").length,
  };
}

function SectionHeader({ title, to, count }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3 mt-6">
      <h2 className="flex items-center gap-2 min-w-0">
        <span className="truncate">{title}</span>
        {count > 0 && <span className="text-[11px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full shrink-0">{count.toLocaleString("fa-IR")}</span>}
      </h2>
      {to && <Link to={to} className="text-xs text-primary font-medium min-h-11 inline-flex items-center shrink-0">همه</Link>}
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const profile = getWorkspaceProfile(user);
  const isManager = user?.role === "manager" || user?.role === "super_admin" || user?.role === "admin";
  const ta = useTaskActions();
  const queryClient = useQueryClient();
  const [showStartWork, setShowStartWork] = useState(false);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", "home", user?.id, user?.role, user?.department],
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
      const [mine, created] = await Promise.all([
        base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 100),
        base44.entities.Task.filter({ creator_id: user.id }, "-created_date", 100),
      ]);
      return mergeUnique([mine, created]);
    },
    enabled: !!user,
  });

  const { data: followUps = [] } = useQuery({
    queryKey: ["follow-ups", "today-home"],
    queryFn: () => crmApi.followUps("today"),
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  const stats = computeStats(tasks);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(today); todayEnd.setHours(23, 59, 59, 999);

  const todayTasks = tasks.filter(t => t.deadline && new Date(t.deadline) >= today && new Date(t.deadline) <= todayEnd && t.status !== "Done");
  const highPriority = tasks.filter(t => {
    const p = t.personal_priority || t.priority;
    return (p === "High" || p === "Urgent" || p === "Critical") && t.status !== "Done";
  });
  const activeTasks = tasks.filter(t => t.status === "In Progress");
  const pausedTasks = tasks.filter(t => t.status === "Paused");
  const delayedTasks = tasks.filter(t => t.status === "Delayed");
  const blockedTasks = tasks.filter(t => t.status === "Blocked");
  const completedToday = tasks.filter(t => t.status === "Done" && t.finished_at && new Date(t.finished_at) >= today);
  const myNotStarted = tasks.filter(t => t.assigned_to_id === user?.id && (t.status === "To Do" || t.status === "Delayed"));
  // v6.5.2: the start sheet also offers paused and blocked tasks (start resumes/unblocks them)
  const myStartable = [...myNotStarted, ...tasks.filter(t => t.assigned_to_id === user?.id && (t.status === "Paused" || t.status === "Blocked"))];
  const delegatedByMe = tasks.filter(t => t.creator_id === user?.id && t.assigned_to_id !== user?.id && t.status !== "Done");

  return (
    <div className="py-4 sm:py-6">
      <div className="mb-5">
        <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString("fa-IR", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="mt-1">{getGreeting()}، {user?.full_name?.split(" ")[0]}</h1>
        <p className="text-sm text-muted-foreground mt-1 leading-6">{profile.headline} — {profile.homeLead}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard icon={ListTodo} label={isManager ? "کل وظایف" : "وظایف من"} value={stats.total.toLocaleString("fa-IR")} color="blue" />
        <StatCard icon={Play} label="در حال انجام" value={stats.active.toLocaleString("fa-IR")} color="orange" />
        <StatCard icon={CheckCircle} label="تکمیل امروز" value={stats.completed.toLocaleString("fa-IR")} color="green" />
        <StatCard icon={AlertTriangle} label="با تأخیر" value={stats.delayed.toLocaleString("fa-IR")} color="orange" />
        <StatCard icon={PauseIcon} label="متوقف" value={stats.paused.toLocaleString("fa-IR")} color="yellow" />
        <StatCard icon={AlertOctagon} label="مسدود" value={stats.blocked.toLocaleString("fa-IR")} color="red" />
      </div>

      <Link to="/assistant" className="card-soft p-4 flex items-center gap-3 btn-press mt-4">
        <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center"><Mic className="w-5 h-5" /></div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">گفتار به متن</p>
          <p className="text-[11px] text-muted-foreground leading-5">متن را با صدا بنویسید.</p>
        </div>
        <span className="text-xs text-primary font-medium shrink-0">شروع</span>
      </Link>

      {profile.homeBlocks.map((block) => {
        if (block === "team" && isManager) {
          return (
            <div key={block}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <Link to="/dashboard" className="card-soft p-4 flex items-center gap-3 btn-press">
                  <div className="w-10 h-10 rounded-xl bg-brand-blue flex items-center justify-center text-white"><LayoutDashboard className="w-5 h-5" /></div>
                  <div><p className="font-semibold text-sm">داشبورد مدیریت</p><p className="text-[11px] text-muted-foreground">تحلیل و گزارش‌ها</p></div>
                </Link>
                <Link to="/transparency" className="card-soft p-4 flex items-center gap-3 btn-press">
                  <div className="w-10 h-10 rounded-xl bg-brand-orange flex items-center justify-center text-white"><Eye className="w-5 h-5" /></div>
                  <div><p className="font-semibold text-sm">مرکز شفافیت</p><p className="text-[11px] text-muted-foreground">وضعیت زنده تیم</p></div>
                </Link>
              </div>
              <LiveTeamActivity />
              <ActiveToday />
            </div>
          );
        }
        if (block === "crmShortcuts" && profile.showCrm) {
          return (
            <div key={block} className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <Link to="/customers" className="card-soft p-4 flex items-center gap-3 btn-press">
                <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center"><Building2 className="w-5 h-5" /></div>
                <div><p className="font-semibold text-sm">پزشکان و کلینیک‌ها</p><p className="text-[11px] text-muted-foreground">پرونده، علاقه و یادداشت صوتی</p></div>
              </Link>
              {profile.showOrders ? (
                <Link to="/orders" className="card-soft p-4 flex items-center gap-3 btn-press">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center"><ClipboardList className="w-5 h-5" /></div>
                  <div><p className="font-semibold text-sm">سفارش دقیق</p><p className="text-[11px] text-muted-foreground">کاتالوگ، تعداد و قیمت</p></div>
                </Link>
              ) : (
                <Link to="/follow-ups" className="card-soft p-4 flex items-center gap-3 btn-press">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center"><Clock className="w-5 h-5" /></div>
                  <div><p className="font-semibold text-sm">صف پیگیری</p><p className="text-[11px] text-muted-foreground">چه شد و چه مانده</p></div>
                </Link>
              )}
            </div>
          );
        }
        if (block === "crmFollowups") {
          return (
            <div key={block}>
              <SectionHeader title="پیگیری‌های امروز" count={(followUps || []).length} to="/follow-ups" />
              {!(followUps || []).length ? (
                <p className="text-sm text-muted-foreground text-center py-3 bg-muted/30 rounded-xl">پیگیری زمان‌بندی‌شده‌ای برای امروز نیست.</p>
              ) : (followUps || []).slice(0, 4).map((f) => (
                <Link key={f.id} to={f.customer_id ? `/customers/${f.customer_id}` : "/follow-ups"} className="card-soft p-4 block mb-4">
                  <p className="font-semibold text-sm">{f.customer_name || f.title}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-6">{f.remaining || f.happened || f.title}</p>
                </Link>
              ))}
            </div>
          );
        }
        if (block === "startWork") {
          return (
            <button key={block} onClick={() => setShowStartWork(true)} className="card-soft p-4 flex items-center gap-3 btn-press mt-4 w-full text-right">
              <div className="w-10 h-10 rounded-xl bg-brand-orange flex items-center justify-center text-white"><Play className="w-5 h-5" /></div>
              <div className="flex-1">
                <p className="font-semibold text-sm">شروع کار</p>
                <p className="text-[11px] text-muted-foreground">
                  {myNotStarted.length > 0
                    ? `${myNotStarted.length.toLocaleString("fa-IR")} وظیفه شروع‌نشده داری`
                    : "وظیفه شروع‌نشده‌ای نداری"}
                </p>
              </div>
              <span className="text-xs text-primary font-medium">مشاهده</span>
            </button>
          );
        }
        if (block === "todayTasks") {
          return (
            <div key={block}>
              <SectionHeader title="وظایف امروز" count={todayTasks.length} to="/tasks?filter=today" />
              {todayTasks.length === 0 ? <p className="text-sm text-muted-foreground text-center py-3 bg-muted/30 rounded-xl">وظیفه‌ای برای امروز نیست</p> : todayTasks.slice(0, 5).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
            </div>
          );
        }
        if (block === "highPriority") {
          return (
            <div key={block}>
              <SectionHeader title="اولویت بالا" count={highPriority.length} to="/tasks?filter=priority" />
              {highPriority.length === 0 ? <p className="text-sm text-muted-foreground text-center py-3 bg-muted/30 rounded-xl">اولویت بالایی وجود ندارد</p> : highPriority.slice(0, 5).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
            </div>
          );
        }
        if (block === "active") {
          return (
            <div key={block}>
              <SectionHeader title="در حال انجام" count={activeTasks.length} to="/tasks?filter=active" />
              {activeTasks.length === 0 ? <p className="text-sm text-muted-foreground text-center py-3 bg-muted/30 rounded-xl">وظیفه فعالی وجود ندارد</p> : activeTasks.slice(0, 5).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
            </div>
          );
        }
        if (block === "delegated" && delegatedByMe.length > 0) {
          return (
            <div key={block}>
              <SectionHeader title="ارجاع‌شده توسط من" count={delegatedByMe.length} to="/tasks?filter=created" />
              {delegatedByMe.slice(0, 5).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
            </div>
          );
        }
        if (block === "blocked" && blockedTasks.length > 0) {
          return (
            <div key={block}>
              <SectionHeader title="مسدودی‌های اخیر" count={blockedTasks.length} to="/tasks?filter=blocked" />
              {blockedTasks.slice(0, 3).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
            </div>
          );
        }
        return null;
      })}

      <Link to="/calendar" className="card-soft p-4 flex items-center gap-3 btn-press mt-4">
        <div className="w-10 h-10 rounded-xl bg-brand-blue-50 text-brand-blue flex items-center justify-center"><CalendarIcon className="w-5 h-5" /></div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">نمای تقویم</p>
          <p className="text-[11px] text-muted-foreground">مشاهده ددلاین‌ها و زمان‌بندی ماهانه</p>
        </div>
        <span className="text-xs text-primary font-medium shrink-0">مشاهده</span>
      </Link>

      <Link to="/users" className="card-soft p-4 flex items-center gap-3 btn-press mt-4 block">
        <div className="w-10 h-10 rounded-xl bg-brand-orange-50 text-brand-orange flex items-center justify-center"><UserPlus className="w-5 h-5" /></div>
        <div className="flex-1">
          <p className="font-semibold text-sm">فهرست کاربران</p>
          <p className="text-[11px] text-muted-foreground">ایجاد وظیفه و پوشه برای همکاران</p>
        </div>
        <span className="text-xs text-primary font-medium">مشاهده</span>
      </Link>

      <TodayWorkSection />

      {pausedTasks.length > 0 && (
        <>
          <SectionHeader title="متوقف شده" count={pausedTasks.length} to="/tasks?filter=paused" />
          {pausedTasks.slice(0, 3).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
        </>
      )}

      {delayedTasks.length > 0 && (
        <>
          <SectionHeader title="با تأخیر" count={delayedTasks.length} to="/tasks?filter=delayed" />
          {delayedTasks.slice(0, 3).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
        </>
      )}

      {completedToday.length > 0 && (
        <>
          <SectionHeader title="تکمیل شده امروز" count={completedToday.length} to="/tasks?filter=done" />
          {completedToday.slice(0, 3).map(t => <TaskCard key={t.id} task={t} onAction={ta.handleAction} />)}
        </>
      )}

      <StartWorkSheet
        open={showStartWork}
        onClose={() => setShowStartWork(false)}
        tasks={myStartable}
        onCreateStart={async (title) => {
          await createAndStartTask(title, user);
          queryClient.invalidateQueries({ queryKey: ["tasks"] });
          queryClient.invalidateQueries({ queryKey: ["activeTask"] });
          setShowStartWork(false);
        }}
        onStart={async (task) => {
          const started = await ta.handleAction("start", task);
          if (started) setShowStartWork(false);
        }}
      />
      <PauseReasonModal open={!!ta.pauseTarget} onClose={() => ta.setPauseTarget(null)} onSelect={ta.confirmPause} />
      {ta.finishTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => ta.setFinishTarget(null)}>
          <div className="bg-card text-card-foreground rounded-2xl p-6 max-w-sm w-full slide-up" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-2">تکمیل وظیفه</h3>
            <p className="text-sm text-muted-foreground mb-6">آیا از تکمیل «{ta.finishTarget.title}» مطمئن هستید؟</p>
            <div className="flex gap-3">
              <button onClick={() => ta.setFinishTarget(null)} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium btn-press">انصراف</button>
              <button onClick={ta.confirmFinish} className="flex-1 py-3 rounded-xl bg-brand-orange text-white font-bold btn-press">تکمیل</button>
            </div>
          </div>
        </div>
      )}
      {ta.startConflict && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => ta.setStartConflict(null)}>
          <div className="bg-card text-card-foreground rounded-2xl p-6 max-w-sm w-full slide-up" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-2">شروع وظیفه جدید</h3>
            <p className="text-sm text-muted-foreground mb-6">شما در حال انجام «{ta.startConflict.activeTask.title}» هستید. ادامه می‌دهید؟</p>
            <div className="flex gap-3">
              <button onClick={() => ta.setStartConflict(null)} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium btn-press">انصراف</button>
              <button onClick={ta.confirmStart} className="flex-1 py-3 rounded-xl bg-brand-orange text-white font-bold btn-press">شروع جدید</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}