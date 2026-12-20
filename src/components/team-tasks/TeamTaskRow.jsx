import React from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Calendar, Clock } from "lucide-react";
import { getStatusConfig, getPriorityConfig } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import LiveWorkTime from "@/components/LiveWorkTime";
import InlineText from "@/components/InlineText";

export default function TeamTaskRow({ task, unreadCount = 0 }) {
  const navigate = useNavigate();
  const status = getStatusConfig(task.status);
  const priority = getPriorityConfig(task.personal_priority || task.priority);
  const commentCount = (task.comments || []).filter(c => !c.is_reaction).length;

  return (
    <div
      onClick={() => navigate(`/tasks/${task.id}`)}
      className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 mb-2 btn-press cursor-pointer shadow-sm"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-semibold text-sm leading-snug flex-1 min-w-0 line-clamp-2"><InlineText text={task.title} /></h3>
        <span className={`text-[10px] px-2 py-0.5 rounded-full ${status.bg} ${status.text} whitespace-nowrap font-medium shrink-0 flex items-center gap-1`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {task.assigned_to_name && (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground min-w-0">
              <UserAvatar id={task.assigned_to_id} name={task.assigned_to_name} className="w-5 h-5 rounded-full bg-brand-orange/10 text-brand-orange text-[8px] font-bold" />
              <span className="truncate">{task.assigned_to_name}</span>
            </span>
          )}
          {task.creator_name && task.creator_id !== task.assigned_to_id && (
            <span className="text-[10px] text-muted-foreground truncate">از طرف: {task.creator_name}</span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 text-[10px] text-muted-foreground">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: priority.color }} title={priority.label} />
          {(task.status === "In Progress" || task.actual_work_time > 0) && (
            <span className="flex items-center gap-0.5">
              <Clock className="w-3 h-3" />
              <LiveWorkTime task={task} className={`tabular-nums ${task.status === "In Progress" ? "text-brand-orange font-semibold" : ""}`} />
            </span>
          )}
          {task.deadline && (
            <span className="flex items-center gap-0.5">
              <Calendar className="w-3 h-3" />
              {new Date(task.deadline).toLocaleDateString("fa-IR", { month: "short", day: "numeric" })}
            </span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/tasks/${task.id}/discussion`); }}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg btn-press touch-target ${
              unreadCount > 0 ? "bg-brand-orange text-white" : "text-brand-blue bg-brand-blue-50"
            }`}
            style={{ minHeight: "28px", minWidth: "auto" }}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {unreadCount > 0 ? (
              <span className="font-bold">{unreadCount.toLocaleString("fa-IR")} جدید</span>
            ) : (
              commentCount > 0 && <span className="font-bold">{commentCount.toLocaleString("fa-IR")}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}