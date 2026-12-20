import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Paperclip, Upload, Download, Eye, Trash2, Loader2, X, AlertCircle,
  FileText, FileSpreadsheet, FileImage, FileArchive, File as FileIcon, Presentation,
} from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";

export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;
export const ATTACHMENT_EXTS = [
  "pdf", "xlsx", "xls", "csv", "docx", "doc", "pptx", "ppt", "odt", "ods", "odp", "rtf", "txt",
  "png", "jpg", "jpeg", "gif", "webp", "heic", "heif", "zip", "rar", "7z",
];
const ACCEPT = ATTACHMENT_EXTS.map((e) => `.${e}`).join(",");

const faNum = (n) => Number(n || 0).toLocaleString("fa-IR");

export function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${faNum(b)} بایت`;
  if (b < 1024 * 1024) return `${(b / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 0 })} کیلوبایت`;
  return `${(b / 1024 / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} مگابایت`;
}

function formatWhen(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      timeZone: "Asia/Tehran", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

const extOf = (name) => (String(name || "").split(".").pop() || "").toLowerCase();

function kindOf(ext) {
  if (["xlsx", "xls", "csv", "ods"].includes(ext)) return { Icon: FileSpreadsheet, cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", label: "اکسل" };
  if (ext === "pdf") return { Icon: FileText, cls: "bg-red-500/10 text-red-600 dark:text-red-400", label: "PDF" };
  if (["doc", "docx", "odt", "rtf", "txt"].includes(ext)) return { Icon: FileText, cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400", label: "سند" };
  if (["ppt", "pptx", "odp"].includes(ext)) return { Icon: Presentation, cls: "bg-orange-500/10 text-orange-600 dark:text-orange-400", label: "ارائه" };
  if (["png", "jpg", "jpeg", "gif", "webp", "heic", "heif"].includes(ext)) return { Icon: FileImage, cls: "bg-violet-500/10 text-violet-600 dark:text-violet-400", label: "تصویر" };
  if (["zip", "rar", "7z"].includes(ext)) return { Icon: FileArchive, cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400", label: "فشرده" };
  return { Icon: FileIcon, cls: "bg-muted text-muted-foreground", label: "فایل" };
}

export function validateAttachment(file) {
  if (!file) return "فایلی انتخاب نشد";
  if (!ATTACHMENT_EXTS.includes(extOf(file.name))) return "این نوع فایل مجاز نیست";
  if (file.size > MAX_ATTACHMENT_BYTES) return "حجم فایل بیشتر از ۲۰ مگابایت است";
  if (file.size === 0) return "فایل خالی است";
  return "";
}

export const attachmentsApi = {
  list: async (parentType, ids) => {
    const url = new URL("/api/v1/attachments", window.location.origin);
    url.searchParams.set("parent_type", parentType);
    url.searchParams.set("parent_ids", ids.join(","));
    const res = await fetch(url.toString(), { credentials: "include", cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "بارگذاری پیوست‌ها ناموفق بود");
    return { items: Array.isArray(json.items) ? json.items : [], can_upload: json.can_upload || {} };
  },
  upload: (parentType, parentId, file, onProgress) => new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("parent_type", parentType);
    form.append("parent_id", parentId);
    form.append("file", file, file.name);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/v1/attachments");
    xhr.withCredentials = true;
    xhr.timeout = 5 * 60 * 1000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      let json = {};
      try { json = JSON.parse(xhr.responseText || "{}"); } catch { json = {}; }
      if (xhr.status >= 200 && xhr.status < 300) resolve(json);
      else if (xhr.status === 413) reject(new Error("حجم فایل بیشتر از ۲۰ مگابایت است"));
      else reject(new Error(json.error || "بارگذاری فایل ناموفق بود"));
    };
    xhr.onerror = () => reject(new Error("خطای شبکه. اتصال خود را بررسی کنید."));
    xhr.ontimeout = () => reject(new Error("زمان بارگذاری به پایان رسید"));
    xhr.send(form);
  }),
  remove: async (id) => {
    const res = await fetch(`/api/v1/attachments/${id}`, { method: "DELETE", credentials: "include" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "حذف پیوست ناموفق بود");
    return json;
  },
};

export function useAttachments(parentType, ids) {
  const list = (ids || []).filter(Boolean);
  const key = list.join(",");
  return useQuery({
    queryKey: ["attachments", parentType, key],
    queryFn: () => attachmentsApi.list(parentType, list),
    enabled: list.length > 0,
    staleTime: 15000,
  });
}

function AttachmentRow({ item, onDelete, deleting }) {
  const ext = (item.ext || extOf(item.filename)).toLowerCase();
  const { Icon, cls, label } = kindOf(ext);
  const isImage = item.previewable && ["png", "jpg", "jpeg", "gif", "webp"].includes(ext);
  return (
    <li className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 rounded-xl bg-card px-2.5 py-2 shadow-soft dark:border dark:border-white/10 min-w-0">
      {isImage ? (
        <a href={`${item.url}?inline=1`} target="_blank" rel="noopener noreferrer" className="shrink-0" aria-label={`نمایش ${item.filename}`}>
          <img src={`${item.url}?inline=1`} alt="" loading="lazy" className="w-10 h-10 rounded-lg object-cover bg-muted" />
        </a>
      ) : (
        <span className={`w-10 h-10 shrink-0 rounded-lg flex flex-col items-center justify-center ${cls}`} title={label}>
          <Icon className="w-5 h-5" />
          <span className="text-[8px] font-bold uppercase leading-none mt-0.5" dir="ltr">{ext.slice(0, 4)}</span>
        </span>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-5 [overflow-wrap:anywhere] line-clamp-2 sm:line-clamp-1" dir="auto" title={item.filename}>{item.filename}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5 leading-5">
          <span className="tabular-nums">{formatBytes(item.file_size)}</span>
          {item.uploaded_by_name ? <span> · {item.uploaded_by_name}</span> : null}
          {item.created_date ? <span className="block sm:inline"><span className="hidden sm:inline"> · </span>{formatWhen(item.created_date)}</span> : null}
        </p>
      </div>
      <div className="flex items-center justify-end gap-1 shrink-0 w-full sm:w-auto border-t border-border/50 pt-1 sm:border-0 sm:pt-0">
        {item.previewable && (
          <a href={`${item.url}?inline=1`} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 btn-press" aria-label="پیش‌نمایش" title="پیش‌نمایش">
            <Eye className="w-4 h-4" />
          </a>
        )}
        <a href={item.url} download={item.filename} className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 btn-press" aria-label="دانلود" title="دانلود">
          <Download className="w-4 h-4" />
        </a>
        {item.can_delete && (
          <button type="button" onClick={() => onDelete(item)} disabled={deleting} className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 btn-press disabled:opacity-50" aria-label="حذف پیوست" title="حذف">
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </button>
        )}
      </div>
    </li>
  );
}

/**
 * Attachments list + uploader for a task or a follow-up.
 * Pass `batch` (result of useAttachments for many parents) on list pages to avoid N requests.
 */
export default function AttachmentPanel({ parentType, parentId, batch, title = "پیوست‌ها", className = "", compact = false }) {
  const own = useAttachments(parentType, batch ? [] : [parentId]);
  const query = batch || own;
  const items = (query.data?.items || []).filter((a) => a.parent_id === parentId);
  const canUpload = !!query.data?.can_upload?.[parentId];
  const inputRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const patchQueue = (key, patch) => setQueue((q) => q.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  const addFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setError("");
    const entries = files.map((file, i) => ({
      key: `${Date.now()}-${i}-${file.name}`,
      file,
      progress: 0,
      error: validateAttachment(file),
      done: false,
    }));
    setQueue((q) => [...q, ...entries]);
    for (const entry of entries) {
      if (entry.error) continue;
      try {
        await attachmentsApi.upload(parentType, parentId, entry.file, (p) => patchQueue(entry.key, { progress: p }));
        patchQueue(entry.key, { progress: 100, done: true });
        setQueue((q) => q.filter((it) => it.key !== entry.key));
        await query.refetch();
      } catch (err) {
        patchQueue(entry.key, { error: err.message || "بارگذاری ناموفق بود" });
      }
    }
  };

  const doDelete = async () => {
    const item = confirm;
    setConfirm(null);
    if (!item) return;
    setDeletingId(item.id);
    setError("");
    try {
      await attachmentsApi.remove(item.id);
      await query.refetch();
    } catch (err) {
      setError(err.message || "حذف پیوست ناموفق بود");
    } finally {
      setDeletingId(null);
    }
  };

  if (!parentId) return null;
  if (query.isLoading && !batch) {
    return null;
  }
  if (!items.length && !canUpload && !queue.length) return null;

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (canUpload) addFiles(e.dataTransfer?.files);
  };

  return (
    <section
      dir="rtl"
      className={`rounded-2xl ${compact ? "" : "bg-muted/30 p-3"} space-y-2.5 ${className}`}
      aria-label={title}
      onDragOver={(e) => { if (canUpload) { e.preventDefault(); setDragOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false); }}
      onDrop={onDrop}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-sm inline-flex items-center gap-1.5">
          <Paperclip className="w-4 h-4 text-primary" />
          {title}
          {items.length > 0 && <span className="text-[11px] font-medium text-muted-foreground">({faNum(items.length)})</span>}
        </h3>
        {canUpload && (
          <button type="button" onClick={() => inputRef.current?.click()} className="min-h-10 px-3 rounded-xl bg-primary/10 text-primary text-xs font-semibold inline-flex items-center gap-1.5 btn-press">
            <Upload className="w-4 h-4" /> افزودن فایل
          </button>
        )}
      </div>

      {canUpload && (
        <>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
          />
          {!items.length && !queue.length && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`w-full rounded-xl border-2 border-dashed px-3 py-4 text-center transition-colors btn-press ${dragOver ? "border-primary bg-primary/10" : "border-border hover:border-primary/60"}`}
            >
              <Upload className="w-5 h-5 mx-auto text-primary mb-1" />
              <span className="block text-xs font-medium">
                <span className="hidden sm:inline">فایل را اینجا رها کنید یا </span>برای انتخاب فایل بزنید
              </span>
              <span className="block text-[10px] text-muted-foreground mt-1">اکسل، PDF، ورد، پاورپوینت، عکس و فایل فشرده · حداکثر ۲۰ مگابایت</span>
            </button>
          )}
          {dragOver && (items.length > 0 || queue.length > 0) && (
            <div className="rounded-xl border-2 border-dashed border-primary bg-primary/10 py-3 text-center text-xs font-medium text-primary">فایل را رها کنید</div>
          )}
        </>
      )}

      {queue.length > 0 && (
        <ul className="space-y-1.5">
          {queue.map((it) => (
            <li key={it.key} className={`rounded-xl px-2.5 py-2 text-xs ${it.error ? "bg-destructive/10" : "bg-card shadow-soft dark:border dark:border-white/10"}`}>
              <div className="flex items-center gap-2 min-w-0">
                {it.error ? <AlertCircle className="w-4 h-4 text-destructive shrink-0" /> : <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />}
                <span className="flex-1 truncate font-medium" dir="auto">{it.file.name}</span>
                {!it.error && <span className="tabular-nums text-muted-foreground shrink-0">{faNum(it.progress)}٪</span>}
                {it.error && (
                  <button type="button" onClick={() => setQueue((q) => q.filter((x) => x.key !== it.key))} className="w-8 h-8 shrink-0 rounded-lg inline-flex items-center justify-center text-muted-foreground btn-press" aria-label="بستن">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {it.error ? (
                <p className="text-destructive mt-1">{it.error}</p>
              ) : (
                <div className="h-1.5 rounded-full bg-muted mt-1.5 overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${it.progress}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
      {query.isError && <p className="text-xs text-destructive">بارگذاری پیوست‌ها ناموفق بود.</p>}

      {items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <AttachmentRow key={item.id} item={item} onDelete={setConfirm} deleting={deletingId === item.id} />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!confirm}
        title="حذف پیوست"
        message={confirm ? `فایل «${confirm.filename}» حذف شود؟` : ""}
        confirmLabel="حذف"
        onConfirm={doDelete}
        onCancel={() => setConfirm(null)}
      />
    </section>
  );
}

/** File picker used while creating a follow-up; files upload right after the follow-up is saved. */
export function PendingAttachmentPicker({ files, onChange }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const add = (list) => {
    const next = [...files];
    const errs = [];
    Array.from(list || []).forEach((f) => {
      const err = validateAttachment(f);
      if (err) errs.push(`${f.name}: ${err}`);
      else next.push(f);
    });
    setError(errs.join(" · "));
    onChange(next);
  };
  return (
    <div
      className="space-y-2"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); add(e.dataTransfer?.files); }}
    >
      <input ref={inputRef} type="file" multiple accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <button type="button" onClick={() => inputRef.current?.click()} className="w-full min-h-11 rounded-2xl border-2 border-dashed border-border hover:border-primary/60 px-3 text-sm inline-flex items-center justify-center gap-2 btn-press">
        <Paperclip className="w-4 h-4 text-primary" /> پیوست فایل (اکسل، PDF، عکس و…)
      </button>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f, i) => {
            const { Icon, cls } = kindOf(extOf(f.name));
            return (
              <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-xl bg-card px-2.5 py-1.5 shadow-soft dark:border dark:border-white/10 min-w-0">
                <span className={`w-8 h-8 shrink-0 rounded-lg inline-flex items-center justify-center ${cls}`}><Icon className="w-4 h-4" /></span>
                <span className="flex-1 min-w-0 text-xs truncate" dir="auto">{f.name}</span>
                <span className="text-[11px] text-muted-foreground shrink-0">{formatBytes(f.size)}</span>
                <button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))} className="w-8 h-8 shrink-0 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-destructive btn-press" aria-label="برداشتن فایل">
                  <X className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
