import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { crmApi } from "@/api/base44Client";
import { CHANNELS } from "./format";
import { VoiceLabeledField } from "@/components/FieldVoiceButton";
import { getWorkspaceProfile } from "@/lib/workspaceProfile";
import { useAuth } from "@/lib/AuthContext";
import ConfirmDialog from "@/components/ConfirmDialog";
import JalaliDueField from "./JalaliDueField";
import { PendingAttachmentPicker, attachmentsApi } from "@/components/attachments/Attachments";

const empty = () => ({
  channel: "call",
  happened: "",
  remaining: "",
  due_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  create_task: true,
  result: "",
});

export default function FollowUpComposer({ onSubmit, submitting, mode = "create", initial }) {
  const { user } = useAuth();
  const hints = getWorkspaceProfile(user).stt;
  const [form, setForm] = useState({ ...empty(), ...initial });
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const qc = useQueryClient();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState("");
  const [uploadError, setUploadError] = useState("");

  const handle = async (e) => {
    e.preventDefault();
    if (!form.due_at) return;
    setUploadError("");
    const created = await onSubmit({
      channel: form.channel,
      happened: form.happened,
      remaining: form.remaining,
      result: form.result,
      due_at: form.due_at,
      create_task: mode === "create" ? form.create_task : false,
      title: form.remaining || form.happened,
    });
    if (mode === "create" && files.length && created?.id) {
      const failed = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setUploading(`در حال بارگذاری فایل ${(i + 1).toLocaleString("fa-IR")} از ${files.length.toLocaleString("fa-IR")}…`);
        try {
          await attachmentsApi.upload("follow_up", created.id, file);
        } catch (err) {
          failed.push(`${file.name}: ${err.message || "ناموفق"}`);
        }
      }
      setUploading("");
      setFiles([]);
      qc.invalidateQueries({ queryKey: ["attachments"] });
      if (failed.length) setUploadError(`پیگیری ثبت شد ولی این فایل‌ها بارگذاری نشدند: ${failed.join(" · ")}`);
    }
    if (mode === "create") setForm(empty());
  };

  return (
    <form onSubmit={handle} className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {CHANNELS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => set({ channel: ch.id })}
            className={`rounded-2xl min-h-11 px-2 text-xs sm:text-sm btn-press ${form.channel === ch.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
          >
            {ch.label}
          </button>
        ))}
      </div>
      <VoiceLabeledField label="چه اتفاقی افتاد؟" value={form.happened} onChange={(v) => set({ happened: v })} required={mode === "create"}>
        <textarea required={mode === "create"} value={form.happened} onChange={(e) => set({ happened: e.target.value })} rows={3} className="w-full rounded-2xl bg-card px-3 py-3 text-sm shadow-soft dark:border dark:border-white/10" placeholder={hints.followHappened} />
      </VoiceLabeledField>
      <VoiceLabeledField label="چه کاری باقی مانده؟" value={form.remaining} onChange={(v) => set({ remaining: v })} required={mode === "create"}>
        <textarea required={mode === "create"} value={form.remaining} onChange={(e) => set({ remaining: e.target.value })} rows={3} className="w-full rounded-2xl bg-card px-3 py-3 text-sm shadow-soft dark:border dark:border-white/10" placeholder={hints.followRemaining} />
      </VoiceLabeledField>
      {mode === "complete" && (
        <VoiceLabeledField label="نتیجه نهایی" value={form.result} onChange={(v) => set({ result: v })}>
          <textarea value={form.result} onChange={(e) => set({ result: e.target.value })} rows={2} className="w-full rounded-2xl bg-card px-3 py-3 text-sm shadow-soft dark:border dark:border-white/10" />
        </VoiceLabeledField>
      )}
      <JalaliDueField value={form.due_at} onChange={(due_at) => set({ due_at })} />
      {mode === "create" && (
        <label className="flex items-center gap-2 text-sm min-h-11">
          <input type="checkbox" checked={form.create_task} onChange={(e) => set({ create_task: e.target.checked })} />
          ساخت وظیفه پیگیری برای مسئول پرونده
        </label>
      )}
      {mode === "create" && <PendingAttachmentPicker files={files} onChange={setFiles} />}
      {uploading && <p className="text-xs text-primary">{uploading}</p>}
      {uploadError && <p className="text-xs text-destructive">{uploadError}</p>}
      <button type="submit" disabled={submitting || !!uploading || !form.due_at} className="w-full min-h-11 rounded-2xl bg-primary text-primary-foreground font-semibold btn-press disabled:opacity-50">
        {submitting || uploading ? "در حال ثبت…" : mode === "edit" ? "ذخیره تغییرات" : mode === "complete" ? "بستن پیگیری" : "ثبت پیگیری"}
      </button>
    </form>
  );
}

export function FollowUpManage({ follow, onChanged }) {
  const { user } = useAuth();
  const canManage = user?.role === "super_admin" || (!!follow?.created_by_id && user?.id === follow.created_by_id);
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["follow-ups"] });
    qc.invalidateQueries({ queryKey: ["customer"] });
    qc.invalidateQueries({ queryKey: ["customers"] });
    onChanged?.();
  };

  const save = async (body) => {
    setBusy(true);
    setError("");
    try {
      await crmApi.updateFollowUp(follow.id, body);
      setEditing(false);
      refresh();
    } catch (err) {
      setError(err.message || "به‌روزرسانی پیگیری ناموفق بود");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await crmApi.deleteFollowUp(follow.id);
      setConfirmDelete(false);
      refresh();
    } catch (err) {
      setConfirmDelete(false);
      setError(err.message || "حذف پیگیری ناموفق بود");
    } finally {
      setBusy(false);
    }
  };

  if (!canManage) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { setError(""); setEditing(true); }} className="min-h-11 px-3 rounded-2xl bg-muted text-sm font-medium btn-press">ویرایش</button>
        <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-11 px-3 rounded-2xl bg-destructive/10 text-destructive text-sm font-medium btn-press">حذف</button>
      </div>
      {error && !editing && <p className="text-xs text-destructive">{error}</p>}
      {editing && (
        <div className="fixed inset-0 z-[80] bg-black/40 flex items-end sm:items-center justify-center" onClick={() => setEditing(false)} role="presentation">
          <div role="dialog" aria-modal="true" aria-label="ویرایش پیگیری" className="bg-card text-card-foreground w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-lift p-4 max-h-[92dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]" onClick={(event) => event.stopPropagation()}>
            <h3 className="font-bold mb-3">ویرایش پیگیری</h3>
            {error && <p className="text-sm text-destructive mb-2">{error}</p>}
            <FollowUpComposer
              mode="edit"
              submitting={busy}
              initial={{
                channel: follow.channel || "call",
                happened: follow.happened || follow.notes || "",
                remaining: follow.remaining || "",
                due_at: follow.due_at,
                result: follow.result || "",
                create_task: false,
              }}
              onSubmit={save}
            />
            <button type="button" onClick={() => setEditing(false)} className="w-full min-h-11 mt-2 rounded-2xl bg-muted font-medium btn-press">بستن</button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmDelete}
        title="حذف پیگیری"
        message="این پیگیری حذف شود؟"
        confirmLabel="حذف"
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
