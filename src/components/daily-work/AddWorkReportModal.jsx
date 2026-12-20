import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { X, Loader2, PlusCircle, Save } from "lucide-react";
import FieldVoiceButton from "@/components/FieldVoiceButton";
import { getWorkspaceProfile } from "@/lib/workspaceProfile";
import WorkReportEditor from "./WorkReportEditor";
import { toPlainReport } from "@/lib/workReportHtml";

const DRAFT_KEY_PREFIX = "daily_work_report_draft";
const MAX_LENGTH = 10000;

function genClientId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "gen-" + Date.now().toString(36) + "-" + Math.random().toString(36).substring(2);
}

export default function AddWorkReportModal({ open, onClose, onSaved, editMode, existingReport, todayDate, reportDate, dateLabel }) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [clientId, setClientId] = useState(null);
  const editorRef = useRef(null);
  const forCalendarDay = Boolean(reportDate);

  const todayLabel = new Date().toLocaleDateString("fa-IR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const shownDate = dateLabel || todayLabel;
  const draftKey = user ? `${DRAFT_KEY_PREFIX}_${user.id}` : "";
  const plainLen = (text || "").trim().length;

  useEffect(() => {
    if (open) {
      setError(null);
      if (editMode && existingReport) {
        setText(toPlainReport(existingReport.work_report_text || ""));
      } else {
        const draft = localStorage.getItem(draftKey);
        setText(draft ? toPlainReport(draft) : "");
        setClientId(genClientId());
      }
      setTimeout(() => editorRef.current?.focus(), 180);
    }
  }, [open, editMode, existingReport, draftKey]);

  useEffect(() => {
    if (open && !editMode && typeof text === "string" && text && !text.includes("[object Object]")) {
      localStorage.setItem(draftKey, text);
    }
  }, [text, open, editMode, draftKey]);

  const clearDraft = () => localStorage.removeItem(draftKey);

  const handleTextChange = (value) => {
    if (typeof value !== "string") return;
    setText(value.slice(0, MAX_LENGTH));
    setError(null);
  };

  const handleSave = async () => {
    const plain = toPlainReport(typeof text === "string" ? text : "");
    if (plain.length < 2) {
      setError("لطفاً کارهایی که امروز انجام داده‌اید را وارد کنید.");
      return;
    }
    if (plain.length > MAX_LENGTH) {
      setError("متن واردشده بیش از حد مجاز است.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const payload = {
        employee_id: session.employee_id,
        work_report_text: plain,
      };

      if (editMode && existingReport) {
        payload.action = "updateDailyWorkReport";
        payload.report_id = existingReport.id;
        if (forCalendarDay) payload.allow_past = true;
      } else {
        payload.action = "createDailyWorkReport";
        payload.client_request_id = clientId;
        if (forCalendarDay) payload.report_date = reportDate;
      }

      const res = await base44.functions.invoke("employeeAuth", payload);
      if (res.data?.error) throw new Error(res.data.error);

      if (!editMode) clearDraft();
      onSaved?.(res.data.report);
      onClose();
    } catch (e) {
      const msg = e.message || "";
      if (msg.includes("network") || msg.includes("fetch") || msg.includes("Failed")) {
        setError("اتصال اینترنت در دسترس نیست؛ متن شما روی دستگاه محفوظ است و پس از اتصال ثبت می‌شود.");
      } else {
        setError(msg || "ذخیره با خطا مواجه شد؛ متن شما محفوظ است.");
      }
    }
    setSaving(false);
  };

  const handleClose = () => {
    if (!editMode && typeof text === "string" && text.trim() && !text.includes("[object Object]")) {
      localStorage.setItem(draftKey, text);
    }
    onClose();
  };

  if (!open) return null;

  return (
    <div className={`fixed inset-0 ${forCalendarDay ? "z-[70]" : "z-[60]"} bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4`} onClick={handleClose} role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
      <div className="bg-card text-card-foreground rounded-t-3xl sm:rounded-3xl w-full sm:max-w-2xl max-h-[92dvh] flex flex-col slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/60 shrink-0">
          <h2 id="report-modal-title" className="font-bold text-base flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-primary" />
            {forCalendarDay
              ? (editMode ? "ویرایش گزارش روزانه" : "ثبت گزارش این روز")
              : (editMode ? "ویرایش گزارش امروز" : "کارهای انجام‌شده امروز")}
          </h2>
          <button onClick={handleClose} className="min-h-11 min-w-11 rounded-xl hover:bg-muted flex items-center justify-center" aria-label="بستن">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {!editMode && (
            <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
              {forCalendarDay
                ? "کارهایی که در این روز انجام داده‌اید را در یک گزارش ثبت کنید."
                : "کارهایی که امروز انجام داده‌اید را در یک گزارش ثبت کنید."}
            </p>
          )}

          <div className="bg-muted/40 rounded-xl px-3 py-2 mb-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">تاریخ گزارش</span>
            <span className="text-xs font-medium">{shownDate}</span>
          </div>

          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="text-xs font-medium text-muted-foreground">{forCalendarDay ? "گزارش کارهای این روز" : "گزارش کارهای امروز"}</label>
            <FieldVoiceButton
              value=""
              onChange={(v) => {
                const added = (v || "").trim();
                if (!added) return;
                editorRef.current?.insertText(added);
              }}
              label={forCalendarDay ? "گزارش این روز" : "گزارش امروز"}
            />
          </div>
          <WorkReportEditor
            ref={editorRef}
            value={text}
            onChange={handleTextChange}
            placeholder={getWorkspaceProfile(user).stt.daily}
            maxLength={MAX_LENGTH}
            disabled={saving}
          />
          <div className="flex justify-between items-center mt-1">
            <span className="text-[10px] text-muted-foreground">{plainLen.toLocaleString("fa-IR")} / {MAX_LENGTH.toLocaleString("fa-IR")}</span>
          </div>

          {error && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-3 mt-2" role="alert" aria-live="polite">
              <p className="text-xs text-destructive">{error}</p>
            </div>
          )}
        </div>

        <div className="flex gap-2 px-5 py-4 border-t border-border/60 shrink-0 pb-safe">
          <button onClick={handleClose} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium text-sm btn-press" disabled={saving}>
            انصراف
          </button>
          <button
            onClick={handleSave}
            disabled={saving || plainLen < 2}
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm btn-press disabled:opacity-40 flex items-center justify-center gap-2"
            style={{ minHeight: "44px" }}
          >
            {saving ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> {forCalendarDay ? "در حال ذخیره…" : "در حال ذخیره گزارش امروز…"}</>
            ) : (
              <><Save className="w-4 h-4" /> {forCalendarDay
                ? (editMode ? "ذخیره تغییرات" : "ثبت گزارش این روز")
                : (editMode ? "ذخیره تغییرات امروز" : "ثبت گزارش امروز")}</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
