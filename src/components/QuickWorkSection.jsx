import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { resumeTask } from "@/lib/taskActions";
import { getQuickWorkTypeLabel, formatDuration, formatPersianDateTime } from "@/lib/constants";
import { Zap, Loader2, Play } from "lucide-react";

export default function QuickWorkSection({ task, user, onChanged }) {
  const [finishing, setFinishing] = useState(false);

  const { data: quickWorks = [], refetch } = useQuery({
    queryKey: ["quickWorks", task.id],
    queryFn: () => base44.entities.QuickWork.filter({ task_id: task.id }, "-created_date", 50),
    enabled: !!task?.id,
  });

  const active = quickWorks.find(q => !q.ended_at && q.user_id === user?.id);
  const finished = quickWorks.filter(q => q.ended_at);

  const handleFinish = async () => {
    setFinishing(true);
    try {
      const now = new Date();
      const duration = Math.max(0, Math.round((now - new Date(active.started_at)) / 1000));
      await base44.entities.QuickWork.update(active.id, { ended_at: now.toISOString(), duration });
      if (task.status === "Paused") await resumeTask(task.id, user);
      await refetch();
      onChanged?.();
    } catch (e) { console.error(e); }
    setFinishing(false);
  };

  if (!active && finished.length === 0) return null;

  return (
    <div className="mb-4">
      {active && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-2">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="font-semibold text-sm text-amber-700 flex-1">در حال انجام کار کوتاه: {active.title}</span>
          </div>
          <button onClick={handleFinish} disabled={finishing} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold btn-press disabled:opacity-50">
            {finishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Play className="w-4 h-4" /> پایان کار کوتاه و بازگشت به تسک</>}
          </button>
        </div>
      )}
      {finished.length > 0 && (
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 shadow-sm">
          <h3 className="font-bold text-sm mb-2 flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500" /> کارهای کوتاه ثبت‌شده</h3>
          <div className="space-y-2">
            {finished.map(q => (
              <div key={q.id} className="flex items-center justify-between gap-2 text-sm border-b border-border/40 last:border-0 pb-2 last:pb-0">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{q.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {q.work_type ? getQuickWorkTypeLabel(q.work_type) + " · " : ""}{formatPersianDateTime(q.started_at)}
                  </p>
                </div>
                <span className="text-xs font-bold text-amber-600 shrink-0">{formatDuration(q.duration)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}