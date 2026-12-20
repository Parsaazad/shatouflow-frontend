import { base44 } from "@/api/base44Client";

// Append-only audit log — records who did what, when, with before/after state
export async function logAudit({ user, action, entityType, entityId, entityName, details, severity = "info", beforeState, afterState }) {
  if (!user || !action) return;
  try {
    await base44.entities.AuditLog.create({
      actor_id: user.id,
      actor_name: user.full_name || user.email,
      actor_role: user.role,
      action,
      entity_type: entityType || "",
      entity_id: entityId || "",
      entity_name: entityName || "",
      details: details || "",
      severity,
      before_state: beforeState || undefined,
      after_state: afterState || undefined,
    });
  } catch (_e) {
    // non-critical — audit logging must never break the main operation
  }
}

// Common audit actions
export const AUDIT_ACTIONS = {
  TASK_CREATED: "task_created",
  TASK_UPDATED: "task_updated",
  TASK_DELETED: "task_deleted",
  TASK_STARTED: "task_started",
  TASK_PAUSED: "task_paused",
  TASK_RESUMED: "task_resumed",
  TASK_FINISHED: "task_finished",
  TASK_BLOCKED: "task_blocked",
  TASK_UNBLOCKED: "task_unblocked",
  TASK_REASSIGNED: "task_reassigned",
  TASK_PRIORITY_CHANGED: "task_priority_changed",
  NOTE_ADDED: "note_added",
  FOLDER_CREATED: "folder_created",
  FOLDER_DELETED: "folder_deleted",
  EMPLOYEE_INVITED: "employee_invited",
  EMPLOYEE_UPDATED: "employee_updated",
  EMPLOYEE_DEACTIVATED: "employee_deactivated",
  EMPLOYEE_ROLE_CHANGED: "employee_role_changed",
  REPORT_GENERATED: "report_generated",
  LOGIN: "login",
  LOGOUT: "logout",
  PASSWORD_CHANGED: "password_changed",
};