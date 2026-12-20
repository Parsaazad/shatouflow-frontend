import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import WorkReportBody, { workReportPreview } from "./WorkReportBody";
import { toPlainReport } from "@/lib/workReportHtml";

function tehranDay(report) {
  if (report.report_date_fa && !report.report_date) return report.report_date_fa;
  const iso = String(report.report_date || "");
  if (!iso) return report.report_date_fa || "";
  const value = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00+03:30` : iso;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return report.report_date_fa || iso;
  return d.toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran", weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function tehranTime(report) {
  const value = report.created_date || report.created_at;
  if (!value) return report.created_at_fa || "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return report.created_at_fa || "";
  return d.toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" });
}

export default function DailyReportEntry({ report, name, previewLength = 160, className = "" }) {
  const [open, setOpen] = useState(false);
  if (!report) return null;
  const { text: preview, isLong } = workReportPreview(report.work_report_text, previewLength);
  const time = tehranTime(report);

  return (
    <article className={`rounded-xl bg-muted/50 p-3 ${className}`}>
      {name ? <p className="text-sm font-medium mb-0.5">{name}</p> : null}
      <p className="text-[11px] text-muted-foreground">
        {tehranDay(report)}
        {time ? ` · ثبت ${time}` : ""}
      </p>
      {open ? (
        <WorkReportBody html={report.work_report_text} className="mt-2" />
      ) : (
        <p className="text-sm leading-6 mt-1 text-foreground/90 line-clamp-3 break-words">
          {preview || "—"}{isLong ? "…" : ""}
        </p>
      )}
      {(isLong || preview !== toPlainReport(report.work_report_text)) && preview ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-1 inline-flex items-center gap-1 min-h-9 text-xs font-medium text-primary btn-press"
        >
          {open ? "بستن" : "مشاهده کامل"}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      ) : null}
    </article>
  );
}
