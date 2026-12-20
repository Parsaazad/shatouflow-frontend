import React from "react";
import { formatPersianDateTime, getStatusConfig } from "@/lib/constants";
import { Plus, Play, Pause, Check, AlertOctagon, Flag, MessageSquare, Clock, Edit3, UserCheck } from "lucide-react";

const EVENT_ICONS = {
  "task_created": { icon: Plus, color: "text-blue-500", bg: "bg-blue-50" },
  "task_started": { icon: Play, color: "text-green-600", bg: "bg-green-50" },
  "task_paused": { icon: Pause, color: "text-yellow-600", bg: "bg-yellow-50" },
  "task_resumed": { icon: Play, color: "text-blue-600", bg: "bg-blue-50" },
  "task_finished": { icon: Check, color: "text-success", bg: "bg-success-soft" },
  "task_blocked": { icon: AlertOctagon, color: "text-error", bg: "bg-error-soft" },
  "blocker_submitted": { icon: AlertOctagon, color: "text-error", bg: "bg-error-soft" },
  "deadline_changed": { icon: Clock, color: "text-brand-orange", bg: "bg-brand-orange-50" },
  "task_reassigned": { icon: UserCheck, color: "text-purple-600", bg: "bg-purple-50" },
  "priority_changed": { icon: Flag, color: "text-purple-600", bg: "bg-purple-50" },
  "note_added": { icon: MessageSquare, color: "text-slate-500", bg: "bg-slate-50" },
  "status_changed": { icon: Edit3, color: "text-blue-500", bg: "bg-blue-50" },
};

const EVENT_LABELS = {
  "task_created": "ایجاد وظیفه",
  "task_started": "شروع وظیفه",
  "task_paused": "توقف وظیفه",
  "task_resumed": "ادامه وظیفه",
  "task_finished": "تکمیل وظیفه",
  "task_blocked": "مسدود شدن",
  "blocker_submitted": "گزارش مسدودی",
  "deadline_changed": "تغییر ددلاین",
  "task_reassigned": "تغییر مسئول",
  "priority_changed": "تغییر اولویت",
  "note_added": "افزودن یادداشت",
  "status_changed": "تغییر وضعیت",
};

export default function TaskTimeline({ statusHistory = [] }) {
  if (!statusHistory || statusHistory.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        <p className="text-xs">رویدادی ثبت نشده است</p>
      </div>
    );
  }

  const events = [...statusHistory].reverse();

  return (
    <div className="relative pr-1">
      {events.map((h, i) => {
        const cfg = EVENT_ICONS[h.status] || EVENT_ICONS["status_changed"];
        const label = h.status && getStatusConfig(h.status)?.label;
        const eventLabel = EVENT_LABELS[h.status] || (label || h.status || "رویداد");
        const isLast = i === events.length - 1;
        const Icon = cfg.icon;

        return (
          <div key={i} className="flex gap-3 relative pb-4">
            {!isLast && (
              <div className="absolute right-[15px] top-8 bottom-0 w-0.5 bg-border" />
            )}
            <div className={`w-8 h-8 rounded-full ${cfg.bg} flex items-center justify-center shrink-0 z-10`}>
              <Icon className={`w-4 h-4 ${cfg.color}`} />
            </div>
            <div className="flex-1 min-w-0 pt-1">
              <p className="text-xs font-medium text-foreground">{eventLabel}</p>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                {h.user_name && (
                  <span className="text-[11px] text-muted-foreground">{h.user_name}</span>
                )}
                {h.timestamp && (
                  <span className="text-[10px] text-muted-foreground/70" dir="auto">
                    {formatPersianDateTime(h.timestamp)}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}