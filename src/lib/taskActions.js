import { base44 } from "@/api/base44Client";

// All task lifecycle actions run server-side (server clock, RBAC, idempotency)
async function call(action, taskId, user, extra = {}) {
  const res = await base44.functions.invoke("taskLifecycle", {
    employee_id: user.id,
    task_id: taskId,
    action,
    ...extra,
  });
  if (res.data?.error) throw new Error(res.data.error);
  return res.data.task;
}

export const startTask = (taskId, user) => call("start", taskId, user);
export const resumeTask = (taskId, user) => call("resume", taskId, user);
export const pauseTask = (taskId, reason, user) => call("pause", taskId, user, { reason });
export const finishTask = (taskId, user) => call("finish", taskId, user);
export const reportBlocker = (taskId, notes, user) => call("block", taskId, user, { notes });
export const unblockTask = (taskId, user) => call("unblock", taskId, user);
export const queueTask = (taskId, user) => call("queue", taskId, user);
export const addNote = (taskId, content, user) => call("note", taskId, user, { content });
export const changePriority = (taskId, priority, user) => call("priority", taskId, user, { priority });
export const reassignTask = (taskId, user, assignedToId) => call("reassign", taskId, user, { assigned_to_id: assignedToId });
// v6.5.2: create a task for myself and start it right away (other running tasks keep running)
export async function createAndStartTask(title, user) {
  const created = await base44.entities.Task.create({
    title,
    assigned_to_id: user.id,
    assigned_to_name: user.full_name,
    creator_id: user.id,
    creator_name: user.full_name,
    department: user.department || "",
  });
  return startTask(created.id, user);
}
