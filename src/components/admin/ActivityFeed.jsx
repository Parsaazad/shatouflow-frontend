import React from "react";
import { Link } from "react-router-dom";
import { Play, Pause, CheckCircle, AlertOctagon, Plus, Clock, UserCog, MessageSquare, FileEdit, RotateCcw } from "lucide-react";
import { formatPersianDateTime } from "@/lib/constants";

const EVENT_CONFIG = {
  task_created: { icon: Plus, color: "text-brand-blue", verb: "ایجاد کرد" },
  task_started: { icon: Play, color: "text-green-600", verb: "شروع کرد" },
  task_paused: { icon: Pause, color: "text-yellow-600", verb: "متوقف کرد" },
  task_resumed: { icon: Play, color: "text-blue-600", verb: "ادامه داد" },
  task_finished: { icon: CheckCircle, color: "text-green-600", verb: "تکمیل کرد" },
  task_blocked: { icon: AlertOctagon, color: "text-red-600", verb: "مسدود کرد" },
  task_reassigned: { icon: UserCog, color: "text-purple-600", verb: "واگذاری تغییر کرد" },
  deadline_changed: { icon: Clock, color: "text-orange-600", verb: "ددلاین تغییر کرد" },
  note_added: { icon: MessageSquare, color: "text-slate-600", verb: "یادداشت افزود" },
  status_changed: { icon: FileEdit, color: "text-blue-600", verb: "وضعیت تغییر کرد" },
};

export default function ActivityFeed({ logs, loading }) {
  if (loading) {
    return (
      <div className="card-soft p-4">
        <p className="text-sm text-muted-foreground text-center py-4">در حال بارگذاری فعالیت‌ها...</p>
      </div>
    );
  }
  if (!logs || logs.length === 0) {
    return (
      <div className="card-soft p-4">
        <p className="text-sm text-muted-foreground text-center py-4">فعالیتی ثبت نشده است</p>
      </div>
    );
  }
  return (
    <div className="card-soft p-3 lg:p-4">
      <div className="space-y-1">
        {logs.map((log, i) => {
          const cfg = EVENT_CONFIG[log.action] || { icon: RotateCcw, color: "text-slate-500", verb: log.action };
          return (
            <Link
              key={log.id || i}
              to={log.task_id ? `/tasks/${log.task_id}` : "#"}
              className="flex items-start gap-3 p-2 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <div className={`w-7 h-7 rounded-lg bg-muted/60 flex items-center justify-center shrink-0 ${cfg.color}`}>
                <cfg.icon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs leading-relaxed">
                  <span className="font-medium">{log.user_name || "نامشخص"}</span>
                  <span className="text-muted-foreground"> {cfg.verb} </span>
                  {log.task_title && <span className="font-medium truncate">«{log.task_title}»</span>}
                </p>
                {log.details && <p className="text-[11px] text-muted-foreground/70 truncate mt-0.5">{log.details}</p>}
                <p className="text-[10px] text-muted-foreground/50 mt-0.5">{formatPersianDateTime(log.created_date)}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}