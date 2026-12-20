export const COLLABORATOR_ROLES = [
  { value: "contributor", label: "همکار اجرایی", badge: "bg-blue-50 text-blue-700", description: "مشاهده، ارسال فایل، کامنت، ثبت پیشرفت" },
  { value: "data_collector", label: "جمع‌آوری دیتا", badge: "bg-amber-50 text-amber-700", description: "ارسال فایل یا داده، ثبت گزارش کوتاه" },
  { value: "reviewer", label: "بازبین", badge: "bg-purple-50 text-purple-700", description: "مشاهده، ثبت نظر و بازبینی" },
  { value: "viewer", label: "ناظر", badge: "bg-slate-100 text-slate-600", description: "فقط مشاهده تسک و پیشرفت" },
];

export const DEFAULT_COLLABORATOR_ROLE = "contributor";

export function getRoleConfig(role) {
  return COLLABORATOR_ROLES.find(r => r.value === role) || COLLABORATOR_ROLES[0];
}

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/msword",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/zip",
  "application/x-zip-compressed",
  "text/csv",
  "text/plain",
];

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

export function getFileIcon(mimeType) {
  if (!mimeType) return "File";
  if (mimeType.startsWith("image/")) return "Image";
  if (mimeType.includes("pdf")) return "FileText";
  if (mimeType.includes("sheet") || mimeType.includes("excel") || mimeType.includes("csv")) return "FileSpreadsheet";
  if (mimeType.includes("zip")) return "FileArchive";
  if (mimeType.includes("word") || mimeType.includes("msword")) return "FileType";
  return "File";
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}