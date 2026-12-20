import React from "react";
import { Link } from "react-router-dom";
import { formatDuration } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import { Play, AlertTriangle, AlertOctagon, CheckCircle, Clock } from "lucide-react";

export default function EmployeeWorkloadCard({ employee, tasks = [] }) {
  const active = tasks.filter(t => t.status === "In Progress");
  const paused = tasks.filter(t => t.status === "Paused");
  const blocked = tasks.filter(t => t.status === "Blocked");
  const delayed = tasks.filter(t => t.status === "Delayed");
  const done = tasks.filter(t => t.status === "Done");
  const totalWork = tasks.reduce((s, t) => s + (t.actual_work_time || 0), 0);
  const openCount = tasks.length - done.length;

  return (
    <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-3.5 shadow-sm">
      <div className="flex items-center gap-3 mb-3">
        <UserAvatar id={employee.id} name={employee.full_name} src={employee.avatar_url} className="w-10 h-10 rounded-full bg-primary/15 text-primary text-sm font-bold ring-1 ring-primary/30" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{employee.full_name}</p>
          <p className="text-[11px] text-muted-foreground truncate">{employee.job_title || employee.department || ""}</p>
        </div>
        <div className="text-left shrink-0">
          <p className="text-xs font-bold">{openCount.toLocaleString("fa-IR")}</p>
          <p className="text-[10px] text-muted-foreground">باز</p>
        </div>
      </div>

      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mb-2.5">
        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(totalWork)}</span>
        {done.length > 0 && <span className="flex items-center gap-1 text-success"><CheckCircle className="w-3 h-3" /> {done.length.toLocaleString("fa-IR")}</span>}
        {delayed.length > 0 && <span className="flex items-center gap-1 text-warning"><AlertTriangle className="w-3 h-3" /> {delayed.length.toLocaleString("fa-IR")}</span>}
        {blocked.length > 0 && <span className="flex items-center gap-1 text-error"><AlertOctagon className="w-3 h-3" /> {blocked.length.toLocaleString("fa-IR")}</span>}
      </div>

      {active.length > 0 ? (
        <div className="bg-success-soft rounded-lg p-2 flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-success timer-pulse shrink-0" />
          <p className="text-xs font-medium text-success truncate flex-1">{active[0].title}</p>
        </div>
      ) : paused.length > 0 ? (
        <div className="bg-warning-soft rounded-lg p-2 flex items-center gap-2">
          <Play className="w-3 h-3 text-warning shrink-0" />
          <p className="text-xs font-medium text-warning truncate flex-1">{paused[0].title}</p>
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground text-center py-1.5">فعالیتی در حال انجام نیست</p>
      )}
    </div>
  );
}