import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import UserAvatar from "@/components/UserAvatar";
import { Activity, ChevronDown, ChevronUp, Users, Loader2, Wifi } from "lucide-react";

export default function LiveTeamActivity() {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(true);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["team-presence", "live"],
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("teamPresence", { action: "getTeamPresence", employee_id: session.employee_id });
      return res.data;
    },
    enabled: !!user,
    refetchInterval: 30000, // poll every 30s as fallback
    refetchOnWindowFocus: true,
  });

  const liveUsers = data?.live || [];

  if (isLoading) {
    return (
      <div className="mt-5">
        <SectionHeader icon={Activity} title="فعالیت زنده تیم" count={null} />
        <div className="card-soft p-4 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-xs">در حال دریافت وضعیت تیم…</span>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mt-5">
        <SectionHeader icon={Activity} title="فعالیت زنده تیم" count={0} />
        <div className="card-soft p-4 text-center">
          <p className="text-xs text-muted-foreground mb-2">وضعیت زنده تیم در حال حاضر در دسترس نیست.</p>
          <button onClick={() => refetch()} className="text-xs text-brand-orange font-medium">تلاش مجدد</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between mb-2"
        aria-expanded={expanded}
        aria-controls="live-team-content"
      >
        <h2 className="font-bold text-base flex items-center gap-2" aria-live="polite">
          <Activity className="w-4 h-4 text-brand-orange" />
          فعالیت زنده تیم
          {liveUsers.length > 0 && (
            <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              {liveUsers.length.toLocaleString("fa-IR")} فعال
            </span>
          )}
        </h2>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>

      {expanded && (
        <div id="live-team-content" className="card-soft p-3">
          {liveUsers.length === 0 ? (
            <div className="text-center py-6">
              <Users className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm font-medium text-muted-foreground">در حال حاضر فعالیت زنده‌ای ثبت نشده است</p>
              <p className="text-[11px] text-muted-foreground/60 mt-1">با شروع فعالیت کارکنان، وضعیت آن‌ها در این بخش نمایش داده می‌شود.</p>
            </div>
          ) : (
            <div className="space-y-2" aria-live="polite">
              {liveUsers.map((u) => (
                <LiveUserRow key={u.user_id} user={u} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LiveUserRow({ user: u }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/30 transition-colors">
      <div className="relative shrink-0">
        <UserAvatar id={u.user_id} name={u.user_name} className="w-9 h-9 rounded-full bg-brand-blue-50 text-brand-blue text-xs font-bold" />
        <span className="absolute -bottom-0.5 -left-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-white" aria-label="در حال فعالیت" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{u.user_name || "کاربر"}</p>
        <div className="flex items-center gap-1.5 flex-wrap">
          {u.department && (
            <span className="text-[10px] bg-brand-blue-50 text-brand-blue px-1.5 py-0.5 rounded">
              {u.department}
            </span>
          )}
          {u.current_task_title ? (
            <span className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
              <Wifi className="w-3 h-3 text-brand-orange" />
              {u.current_task_title}
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 timer-pulse" />
              در حال فعالیت
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, count }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="w-4 h-4 text-brand-orange" />
      <span className="font-bold text-base">{title}</span>
      {count !== null && count > 0 && (
        <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">{count.toLocaleString("fa-IR")}</span>
      )}
    </div>
  );
}