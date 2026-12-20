import React, { useEffect, useMemo, useState } from "react";
import { FileText } from "lucide-react";
import { formatPersianDateTime } from "@/lib/constants";
import WorkReportBody from "./WorkReportBody";

export function cheapPreview(html, max = 180) {
  if (!html) return { text: "", isLong: false };
  const plain = String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= max) return { text: plain, isLong: false };
  return { text: plain.slice(0, max), isLong: true };
}

function CalendarDayReport({ report }) {
  const [open, setOpen] = useState(false);
  const preview = useMemo(
    () => (report ? cheapPreview(report.work_report_text, 180) : { text: "", isLong: false }),
    [report]
  );

  useEffect(() => {
    setOpen(false);
  }, [report?.id]);

  if (!report) {
    return (
      <div className="flex items-center gap-2 bg-muted rounded-2xl p-3">
        <FileText className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
        <span className="text-sm text-muted-foreground">گزارش روزانه ثبت نشده</span>
      </div>
    );
  }

  return (
    <div className="bg-primary/10 rounded-2xl p-4 [contain:content]">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="flex items-center gap-1.5 text-sm font-bold text-primary">
          <FileText className="w-4 h-4 shrink-0" aria-hidden="true" /> گزارش روزانه
        </span>
        {report.updated_date ? (
          <span className="text-[11px] text-muted-foreground shrink-0" dir="auto">
            آخرین ویرایش: {formatPersianDateTime(report.updated_date)}
          </span>
        ) : null}
      </div>
      {open ? (
        <WorkReportBody html={report.work_report_text} />
      ) : (
        <p dir="rtl" className="text-sm leading-6 text-foreground/90 line-clamp-3 break-words [unicode-bidi:plaintext]">
          {preview.text || "—"}
          {preview.isLong ? "…" : ""}
        </p>
      )}
      {preview.isLong ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-1 min-h-11 text-sm font-medium text-primary touch-manipulation select-none"
        >
          {open ? "بستن" : "مشاهده کامل"}
        </button>
      ) : null}
    </div>
  );
}

export default React.memo(CalendarDayReport);
