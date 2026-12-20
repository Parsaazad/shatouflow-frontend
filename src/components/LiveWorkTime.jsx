import React, { useState, useEffect } from "react";
import { formatDuration } from "@/lib/constants";

/**
 * Displays the actual work time of a task.
 * - When "In Progress" with timer_started_at: counts up live (actual_work_time + elapsed since timer start)
 * - When paused/done: shows the static saved value (pause time is NOT counted)
 */
export default function LiveWorkTime({ task, className }) {
  const [live, setLive] = useState(null);

  const isRunning = task.status === "In Progress" && task.timer_started_at;

  useEffect(() => {
    if (!isRunning) {
      setLive(null);
      return;
    }
    const update = () => {
      const now = Date.now();
      const started = new Date(task.timer_started_at).getTime();
      setLive((task.actual_work_time || 0) + Math.max(0, Math.floor((now - started) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [isRunning, task.timer_started_at, task.actual_work_time]);

  return (
    <span className={className ?? `font-bold text-base tabular-nums ${isRunning ? "text-brand-orange" : ""}`}>
      {formatDuration(live ?? task.actual_work_time)}
    </span>
  );
}