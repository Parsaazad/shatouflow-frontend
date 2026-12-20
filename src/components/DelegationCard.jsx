import React from "react";
import { useNavigate } from "react-router-dom";
import { CheckCheck, Clock, ArrowLeft } from "lucide-react";
import { getStatusConfig, getPriorityConfig, formatPersianDate, formatPersianDateTime } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";

export default function DelegationCard({ task }) {
  const navigate = useNavigate();
  const status = getStatusConfig(task.status);
  const priority = getPriorityConfig(task.priority);

  return (
    <button
      onClick={() => navigate(`/tasks/${task.id}`)}
      className="w-full text-right bg-card text-card-foreground rounded-2xl border border-border/60 p-3 shadow-sm btn-press"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-bold leading-snug flex-1 truncate">{task.title}</p>
        <span className={`text-[10px] px-2 py-0.5 rounded-full ${status.bg} ${status.text} font-medium whitespace-nowrap shrink-0 flex items-center gap-1`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>

      <div className="flex items-center gap-1.5 mb-2">
        <UserAvatar id={task.creator_id} name={task.creator_name} className="w-6 h-6 rounded-full bg-brand-blue text-white text-[9px] font-bold" />
        <span className="text-[11px] text-muted-foreground truncate max-w-[80px]">{task.creator_name}</span>
        <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <UserAvatar id={task.assigned_to_id} name={task.assigned_to_name} className="w-6 h-6 rounded-full bg-brand-orange text-white text-[9px] font-bold" />
        <span className="text-[11px] font-medium truncate">{task.assigned_to_name}</span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md" style={{ backgroundColor: priority.color + "15", color: priority.color }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
          {priority.label}
        </span>
        {task.deadline && (
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Clock className="w-3 h-3" /> {formatPersianDate(task.deadline)}
          </span>
        )}
        {task.seen_at ? (
          <span className="flex items-center gap-1 text-[10px] text-info bg-info-soft px-2 py-0.5 rounded-full mr-auto" title={formatPersianDateTime(task.seen_at)}>
            <CheckCheck className="w-3 h-3" /> دیده شد
          </span>
        ) : (
          <span className="text-[10px] text-warning bg-warning-soft px-2 py-0.5 rounded-full mr-auto">
            هنوز دیده نشده
          </span>
        )}
      </div>
    </button>
  );
}