// Granular RBAC permission system
// Roles inherit permissions from lower roles: super_admin > admin > manager > user

export const PERMISSIONS = {
  // Task operations
  TASK_CREATE: "task:create",
  TASK_EDIT_ANY: "task:edit_any",
  TASK_EDIT_OWN: "task:edit_own",
  TASK_DELETE: "task:delete",
  TASK_REASSIGN: "task:reassign",
  TASK_VIEW_ALL: "task:view_all",
  TASK_VIEW_DEPT: "task:view_dept",
  TASK_CHANGE_PRIORITY: "task:change_priority",
  TASK_CHANGE_DEADLINE: "task:change_deadline",

  // Employee management
  EMPLOYEE_INVITE: "employee:invite",
  EMPLOYEE_EDIT: "employee:edit",
  EMPLOYEE_DEACTIVATE: "employee:deactivate",
  EMPLOYEE_VIEW_ALL: "employee:view_all",
  EMPLOYEE_CHANGE_ROLE: "employee:change_role",

  // Folder management
  FOLDER_CREATE: "folder:create",
  FOLDER_DELETE: "folder:delete",
  FOLDER_SHARE: "folder:share",

  // Reports & Analytics
  REPORT_GENERATE: "report:generate",
  REPORT_VIEW_ALL: "report:view_all",
  REPORT_EXPORT: "report:export",

  // Audit & System
  AUDIT_VIEW: "audit:view",
  SYSTEM_SETTINGS: "system:settings",
};

const ROLE_PERMISSIONS = {
  super_admin: Object.values(PERMISSIONS),
  admin: Object.values(PERMISSIONS).filter(p => p !== "system:settings"),
  manager: [
    PERMISSIONS.TASK_CREATE,
    PERMISSIONS.TASK_EDIT_OWN,
    PERMISSIONS.TASK_REASSIGN,
    PERMISSIONS.TASK_VIEW_ALL,
    PERMISSIONS.TASK_VIEW_DEPT,
    PERMISSIONS.TASK_CHANGE_PRIORITY,
    PERMISSIONS.TASK_CHANGE_DEADLINE,
    PERMISSIONS.EMPLOYEE_VIEW_ALL,
    PERMISSIONS.FOLDER_CREATE,
    PERMISSIONS.FOLDER_SHARE,
    PERMISSIONS.REPORT_GENERATE,
    PERMISSIONS.REPORT_VIEW_ALL,
    PERMISSIONS.REPORT_EXPORT,
  ],
  viewer: [
    PERMISSIONS.TASK_VIEW_ALL,
    PERMISSIONS.EMPLOYEE_VIEW_ALL,
    PERMISSIONS.REPORT_VIEW_ALL,
    PERMISSIONS.REPORT_EXPORT,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.FOLDER_CREATE,
  ],
  user: [
    PERMISSIONS.TASK_EDIT_OWN,
    PERMISSIONS.TASK_CHANGE_PRIORITY,
    PERMISSIONS.FOLDER_CREATE,
  ],
};

export function hasPermission(user, permission) {
  if (!user || !permission) return false;
  // Explicit permissions override role-based
  if (user.permissions?.includes(permission)) return true;
  const rolePerms = ROLE_PERMISSIONS[user.role] || [];
  return rolePerms.includes(permission);
}

export function hasAnyPermission(user, permissions) {
  return permissions.some(p => hasPermission(user, p));
}

export function getRolePermissions(role) {
  return ROLE_PERMISSIONS[role] || [];
}

export const PERMISSION_LABELS = {
  [PERMISSIONS.TASK_CREATE]: "ایجاد وظیفه",
  [PERMISSIONS.TASK_EDIT_ANY]: "ویرایش همه وظایف",
  [PERMISSIONS.TASK_EDIT_OWN]: "ویرایش وظایف خود",
  [PERMISSIONS.TASK_DELETE]: "حذف وظیفه",
  [PERMISSIONS.TASK_REASSIGN]: "محول‌کردن وظیفه",
  [PERMISSIONS.TASK_VIEW_ALL]: "مشاهده همه وظایف",
  [PERMISSIONS.TASK_VIEW_DEPT]: "مشاهده وظایف دپارتمان",
  [PERMISSIONS.TASK_CHANGE_PRIORITY]: "تغییر اولویت",
  [PERMISSIONS.TASK_CHANGE_DEADLINE]: "تغییر ددلاین",
  [PERMISSIONS.EMPLOYEE_INVITE]: "دعوت کارمند",
  [PERMISSIONS.EMPLOYEE_EDIT]: "ویرایش کارمند",
  [PERMISSIONS.EMPLOYEE_DEACTIVATE]: "غیرفعال‌کردن کارمند",
  [PERMISSIONS.EMPLOYEE_VIEW_ALL]: "مشاهده همه کارکنان",
  [PERMISSIONS.EMPLOYEE_CHANGE_ROLE]: "تغییر نقش کاربر",
  [PERMISSIONS.FOLDER_CREATE]: "ایجاد پوشه",
  [PERMISSIONS.FOLDER_DELETE]: "حذف پوشه",
  [PERMISSIONS.FOLDER_SHARE]: "اشتراک‌گذاری پوشه",
  [PERMISSIONS.REPORT_GENERATE]: "تولید گزارش",
  [PERMISSIONS.REPORT_VIEW_ALL]: "مشاهده همه گزارش‌ها",
  [PERMISSIONS.REPORT_EXPORT]: "خروجی گزارش",
  [PERMISSIONS.AUDIT_VIEW]: "مشاهده لاگ ممیزی",
  [PERMISSIONS.SYSTEM_SETTINGS]: "تنظیمات سیستم",
};

export const ROLE_LABELS = {
  super_admin: "مدیر ارشد",
  admin: "مدیر کل",
  manager: "مدیر",
  viewer: "ناظر (فقط مشاهده)",
  user: "کارمند",
};