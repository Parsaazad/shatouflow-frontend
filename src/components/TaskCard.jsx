import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, Pause, Play, Check, AlertOctagon, Calendar, Timer, ArrowLeft, UserCircle, UserCheck, Pencil } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import TaskFormModal from "@/components/TaskFormModal";
import { getStatusConfig, getPriorityConfig, getDepartmentLabel, formatPersianDateTime } from "@/lib/constants";
import LiveWorkTime from "@/components/LiveWorkTime";
import InlineText from "@/components/InlineText";

export default function TaskCard({ task, onAction }) {
  const navigate = useNavigate();
  const status = getStatusConfig(task.status);
  const priority = getPriorityConfig(task.personal_priority || task.priority);
  const isDelayed = task.status === "Delayed" || Boolean(task.is_delayed);
  const isActive = task.status === "In Progress";
  const isDone = task.status === "Done";
  const isBlocked = task.status === "Blocked";
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  // v6.5: in-progress, paused, blocked and completed tasks can be edited
  // straight from the card (same permission as the task page's edit button).
  const isLeader = user?.role === "manager" || user?.role === "admin" || user?.role === "super_admin";
  const canEdit = !!user && task.status !== "To Do" && (isLeader || task.creator_id === user.id || task.assigned_to_id === user.id);

  const handleAction = (e, action) => {
    e.stopPropagation();
    onAction?.(action, task);
  };

  const creatorName = task.creator_name;
  const assigneeName = task.assigned_to_name;
  const showDelegation = creatorName || assigneeName;

  return (
    <div
      onClick={() => navigate(`/tasks/${task.id}`)}
      className={`card-soft p-4 mb-4 cursor-pointer overflow-hidden ${isDelayed ? "ring-1 ring-warning/40" : ""} ${isBlocked ? "ring-1 ring-error/40" : ""}`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-sm sm:text-[15px] leading-snug flex-1 min-w-0 line-clamp-2 text-foreground"><InlineText text={task.title} /></h3>
        <span className={`text-[11px] px-2.5 py-1 rounded-xl ${status.bg} ${status.text} whitespace-nowrap font-medium shrink-0 inline-flex items-center gap-1.5`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-3">
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-xl bg-muted text-foreground inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: priority.color }} />
          {priority.label}
        </span>
        {task.department && (
          <span className="text-[11px] bg-muted text-foreground px-2.5 py-1 rounded-xl font-medium">
            {getDepartmentLabel(task.department)}
          </span>
        )}
        {task.task_type && (
          <span className="text-[11px] bg-muted text-muted-foreground px-2.5 py-1 rounded-xl">{task.task_type}</span>
        )}
        {task.pause_count > 0 && (
          <span className="text-[11px] text-warning inline-flex items-center gap-0.5 font-medium">
            <Pause className="w-3 h-3" /> {task.pause_count.toLocaleString("fa-IR")} توقف
          </span>
        )}
      </div>

      {showDelegation && (
        <div className="flex items-center gap-1.5 flex-wrap mb-3 text-[11px]">
          {creatorName && (
            <span className="inline-flex items-center gap-1.5 bg-muted text-foreground px-2.5 py-1.5 rounded-xl max-w-[45%]">
              <UserCircle className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="font-medium truncate">{creatorName}</span>
            </span>
          )}
          {creatorName && assigneeName && creatorName !== assigneeName && (
            <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          )}
          {assigneeName && assigneeName !== creatorName && (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl max-w-[50%] ${isActive ? "bg-primary/15 text-primary" : "bg-muted text-foreground"}`}>
              {isActive ? <UserCheck className="w-3.5 h-3.5 shrink-0" /> : <UserCircle className="w-3.5 h-3.5 shrink-0" />}
              <span className="font-medium truncate">{assigneeName}</span>
              {isActive && <span className="text-[10px] shrink-0">در حال انجام</span>}
            </span>
          )}
        </div>
      )}

      {task.progress > 0 && !isDone && (
        <div className="mb-3">
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-primary transition-all duration-apple ease-apple" style={{ width: `${task.progress}%` }} />
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
          {task.created_date && (
            <span className="inline-flex items-center gap-1">
              <Timer className="w-3.5 h-3.5" /> {formatPersianDateTime(task.created_date)}
            </span>
          )}
          {(isActive || task.actual_work_time > 0) && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <LiveWorkTime task={task} className={`tabular-nums ${isActive ? "text-brand-orange font-semibold" : ""}`} />
            </span>
          )}
          {task.deadline && (
            <span className={`inline-flex items-center gap-1 ${isDelayed ? "text-warning font-medium" : ""}`}>
              <Calendar className="w-3.5 h-3.5" />
              {new Date(task.deadline).toLocaleDateString("fa-IR", { month: "short", day: "numeric" })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          {canEdit && (
            <button
              onClick={(e) => { e.stopPropagation(); setEditing(true); }}
              className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1 text-xs font-semibold text-brand-blue bg-brand-blue-50 px-3 rounded-2xl btn-press"
              aria-label={`ویرایش ${task.title}`}
              title="ویرایش"
            >
              <Pencil className="w-3.5 h-3.5" /> {isDone ? "ویرایش" : null}
            </button>
          )}
          {!isDone && !isBlocked && task.status === "To Do" && (
            <button onClick={(e) => handleAction(e, "start")} className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-success bg-success-soft px-3 rounded-2xl btn-press">
              <Play className="w-3.5 h-3.5" /> شروع
            </button>
          )}
          {isActive && (
            <button onClick={(e) => handleAction(e, "pause")} className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-warning bg-warning-soft px-3 rounded-2xl btn-press">
              <Pause className="w-3.5 h-3.5" /> توقف
            </button>
          )}
          {task.status === "Paused" && (
            <button onClick={(e) => handleAction(e, "resume")} className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-primary bg-primary/15 px-3 rounded-2xl btn-press">
              <Play className="w-3.5 h-3.5" /> ادامه
            </button>
          )}
          {(isActive || task.status === "Paused") && (
            <button onClick={(e) => handleAction(e, "finish")} className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-primary-foreground bg-primary px-3 rounded-2xl btn-press">
              <Check className="w-3.5 h-3.5" /> پایان
            </button>
          )}
          {isDelayed && task.status !== "To Do" && !isActive && task.status !== "Paused" && !isDone && !isBlocked && (
            <button onClick={(e) => handleAction(e, "start")} className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-warning bg-warning-soft px-3 rounded-2xl btn-press">
              <Play className="w-3.5 h-3.5" /> شروع
            </button>
          )}
          {isBlocked && canEdit && (
            <button onClick={(e) => handleAction(e, "start")} className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-success bg-success-soft px-3 rounded-2xl btn-press">
              <Play className="w-3.5 h-3.5" /> شروع
            </button>
          )}
          {isBlocked && (
            <span className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-error bg-error-soft px-3 rounded-2xl">
              <AlertOctagon className="w-3.5 h-3.5" /> مسدود
            </span>
          )}
        </div>
      </div>
      {editing && (
        <div onClick={(e) => e.stopPropagation()}>
          <TaskFormModal
            open={editing}
            onClose={() => setEditing(false)}
            editTask={task}
            onSaved={() => {
              queryClient.invalidateQueries({ queryKey: ["tasks"] });
              queryClient.invalidateQueries({ queryKey: ["activeTask"] });
              queryClient.invalidateQueries({ queryKey: ["task", task.id] });
            }}
          />
        </div>
      )}
    </div>
  );
}
