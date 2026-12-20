import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { getDepartmentLabel, formatDuration } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import { CheckCircle2, ChevronDown, ChevronUp, Clock, Loader2, CalendarCheck } from "lucide-react";

export default function ActiveToday() {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(true);
  const [expandedUsers, setExpandedUsers] = useState({});

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["team-presence", "active-today"],
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("teamPresence", { action: "getTeamPresence", employee_id: session.employee_id });
      return res.data;
    },
    enabled: !!user,
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });

  const activeToday = data?.active_today || [];

  const toggleUser = (userId) => {
    setExpandedUsers((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  if (isLoading) {
    return (
      <div className="mt-3">
        <Header expanded={expanded} onToggle={() => setExpanded(!expanded)} count={null} />
        {expanded && (
          <div className="card-soft p-4 flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-xs">در حال دریافت وضعیت تیم…</span>
          </div>
        )}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mt-3">
        <Header expanded={expanded} onToggle={() => setExpanded(!expanded)} count={0} />
        {expanded && (
          <div className="card-soft p-4 text-center">
            <p className="text-xs text-muted-foreground mb-2">دریافت اطلاعات افراد فعال امروز ناموفق بود.</p>
            <button onClick={() => refetch()} className="text-xs text-brand-orange font-medium">تلاش مجدد</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3">
      <Header expanded={expanded} onToggle={() => setExpanded(!expanded)} count={activeToday.length} />

      {expanded && (
        <div className="card-soft p-3">
          {activeToday.length === 0 ? (
            <div className="text-center py-6">
              <CalendarCheck className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm font-medium text-muted-foreground">امروز هنوز فعالیتی ثبت نشده است</p>
              <p className="text-[11px] text-muted-foreground/60 mt-1">با ورود و فعالیت واقعی کارکنان، خلاصه عملکرد روزانه در این بخش نمایش داده می‌شود.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {activeToday.map((u) => (
                <ActiveUserRow
                  key={u.user_id}
                  user={u}
                  expanded={!!expandedUsers[u.user_id]}
                  onToggle={() => toggleUser(u.user_id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Header({ expanded, onToggle, count }) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between mb-2"
      aria-expanded={expanded}
      aria-controls="active-today-content"
    >
      <h2 className="font-bold text-base flex items-center gap-2">
        <CalendarCheck className="w-4 h-4 text-brand-blue" />
        افراد فعال امروز
        {count !== null && count > 0 && (
          <span className="text-xs bg-brand-blue-50 text-brand-blue px-1.5 py-0.5 rounded-full">
            {count.toLocaleString("fa-IR")}
          </span>
        )}
      </h2>
      {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
    </button>
  );
}

function ActiveUserRow({ user: u, expanded, onToggle }) {
  return (
    <div className="rounded-xl border border-border/40 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-2.5 hover:bg-muted/30 transition-colors min-h-[44px]"
        aria-expanded={expanded}
      >
        <UserAvatar id={u.user_id} name={u.user_name} className="w-9 h-9 rounded-full bg-muted text-muted-foreground text-xs font-bold" />
        <div className="flex-1 min-w-0 text-right">
          <p className="text-sm font-medium truncate">{u.user_name || "کاربر"}</p>
          <div className="flex items-center gap-2 flex-wrap">
            {u.department && (
              <span className="text-[10px] bg-brand-blue-50 text-brand-blue px-1.5 py-0.5 rounded">
                {getDepartmentLabel(u.department)}
              </span>
            )}
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(u.active_duration_seconds)}
            </span>
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-green-500" />
              {u.completed_task_count.toLocaleString("fa-IR")} تکمیل
            </span>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-1 bg-muted/20 border-t border-border/30">
          {u.last_activity && (
            <p className="text-[10px] text-muted-foreground mb-2 mt-2">
              آخرین فعالیت: {new Date(u.last_activity).toLocaleString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
          {u.completed_tasks && u.completed_tasks.length > 0 ? (
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-muted-foreground mb-1">وظایف تکمیل‌شده امروز:</p>
              {u.completed_tasks.map((t) => (
                <Link
                  key={t.id}
                  to={`/tasks/${t.id}`}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-card text-card-foreground transition-colors min-h-[36px]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                  <span className="text-xs truncate flex-1">{t.title}</span>
                  {t.finished_at && (
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {new Date(t.finished_at).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground py-1">وظیفه‌ای امروز تکمیل نکرده است.</p>
          )}
        </div>
      )}
    </div>
  );
}