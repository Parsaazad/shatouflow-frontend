import React, { useState } from "react";
import { Pencil, Printer, History, Lock, Clock, FileText } from "lucide-react";
import WorkReportBody from "./WorkReportBody";
import { toPlain } from "@/lib/workReportHtml";

export default function TodayReportCard({ report, onEdit, onPrint, onViewHistory }) {
  const [expanded, setExpanded] = useState(false);

  if (!report) return null;

  const rawText = report.work_report_text || "";
  const isLong = toPlain(rawText).length > 300;

  const createdTime = report.created_date
    ? new Date(report.created_date).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })
    : "";
  const updatedTime = report.updated_date && report.updated_date !== report.created_date
    ? new Date(report.updated_date).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })
    : null;

  const isToday = !report.is_historical_locked && report.status !== "historical_locked";

  return (
    <div className="card-soft p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-orange-50 text-brand-orange flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm">گزارش کارهای امروز</span>
        </div>
        {isToday ? (
          <span className="text-[10px] bg-brand-orange-50 text-brand-orange px-2 py-0.5 rounded-full flex items-center gap-1">
            <Clock className="w-3 h-3" /> قابل ویرایش
          </span>
        ) : (
          <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full flex items-center gap-1">
            <Lock className="w-3 h-3" /> فقط قابل مشاهده
          </span>
        )}
      </div>

      <WorkReportBody html={rawText} clamp={!expanded && isLong} />

      {isLong && (
        <button onClick={() => setExpanded(!expanded)} className="text-xs text-brand-orange font-medium mt-1.5">
          {expanded ? "مشاهده کمتر" : "مشاهده کامل گزارش"}
        </button>
      )}

      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border/40 text-[10px] text-muted-foreground">
        <span>ثبت: {createdTime}</span>
        {updatedTime && <span className="text-brand-orange">ویرایش: {updatedTime}</span>}
        <span>نسخه {(report.revision_number || 1).toLocaleString("fa-IR")}</span>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        {isToday && (
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 text-xs bg-brand-blue-50 text-brand-blue px-3 py-2 rounded-lg font-medium btn-press"
            style={{ minHeight: "36px" }}
          >
            <Pencil className="w-3.5 h-3.5" /> ویرایش گزارش امروز
          </button>
        )}
        <button
          onClick={onPrint}
          className="flex items-center gap-1.5 text-xs bg-muted text-foreground px-3 py-2 rounded-lg font-medium btn-press"
          style={{ minHeight: "36px" }}
        >
          <Printer className="w-3.5 h-3.5" /> چاپ گزارش
        </button>
        <button
          onClick={onViewHistory}
          className="flex items-center gap-1.5 text-xs text-muted-foreground px-3 py-2 rounded-lg font-medium hover:bg-muted transition-colors btn-press"
          style={{ minHeight: "36px" }}
        >
          <History className="w-3.5 h-3.5" /> گزارش‌های گذشته
        </button>
      </div>
    </div>
  );
}