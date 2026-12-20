import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { startTask, pauseTask, resumeTask, finishTask } from "@/lib/taskActions";

export function useTaskActions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [pauseTarget, setPauseTarget] = useState(null);
  const [finishTarget, setFinishTarget] = useState(null);
  const [startConflict, setStartConflict] = useState(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    queryClient.invalidateQueries({ queryKey: ["activeTask"] });
  };

  const handleAction = async (action, task) => {
    try {
      if (action === "start") {
        // v6.5: several tasks can run at the same time — starting a task no
        // longer asks to pause the one already in progress.
        const started = await startTask(task.id, user);
        if (started) {
          queryClient.setQueryData(["activeTask", user?.id], started);
        }
        invalidate();
        return true;
      } else if (action === "pause") {
        setPauseTarget(task);
      } else if (action === "resume") {
        await resumeTask(task.id, user);
        invalidate();
      } else if (action === "finish") {
        setFinishTarget(task);
      }
    } catch (e) {
      console.error("Task action failed:", e);
    }
  };

  const confirmPause = async (reason) => {
    if (!pauseTarget) return;
    await pauseTask(pauseTarget.id, reason, user);
    queryClient.setQueryData(["activeTask", user?.id], null);
    setPauseTarget(null);
    invalidate();
  };

  const confirmFinish = async () => {
    if (!finishTarget) return;
    await finishTask(finishTarget.id, user);
    queryClient.setQueryData(["activeTask", user?.id], null);
    setFinishTarget(null);
    invalidate();
  };

  const confirmStart = async () => {
    if (!startConflict) return;
    await pauseTask(startConflict.activeTask.id, "Urgent Interrupt", user);
    const started = await startTask(startConflict.newTask.id, user);
    if (started) {
      queryClient.setQueryData(["activeTask", user?.id], started);
    }
    setStartConflict(null);
    invalidate();
  };

  return {
    handleAction,
    pauseTarget, setPauseTarget, confirmPause,
    finishTarget, setFinishTarget, confirmFinish,
    startConflict, setStartConflict, confirmStart,
  };
}