import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Eye, FileClock, Download } from "lucide-react";
import { formatPersianDate } from "@/lib/constants";
import ReportViewer from "@/components/reports/ReportViewer";
import { triggerDownload } from "@/lib/reportExport";

export default function ReportHistory({ refreshKey }) {
  const { user } = useAuth();
  const [viewing, setViewing] = useState(null);
  const [savingId, setSavingId] = useState("");

  const saveHtml = async (report) => {
    if (!report?.file_url || savingId) return;
    setSavingId(report.id);
    try {
      const res = await fetch(report.file_url, { credentials: "include" });
      if (!res.ok) return;
      const blob = await res.blob();
      triggerDownload(blob, `گزارش-${report.subject_name || ""}.html`);
    } finally {
      setSavingId("");
    }
  };
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["generatedReports", user?.id, refreshKey],
    queryFn: () => base44.entities.GeneratedReport.filter({ creator_id: user.id }, "-created_date", 20),
    enabled: !!user?.id,
  });

  return (
    <div className="mb-4">
      <h2 className="font-bold text-sm mb-2 flex items-center gap-2">
        <FileClock className="w-4 h-4" /> تاریخچه گزارش‌های HTML
      </h2>
      {isLoading ? (
        <p className="text-xs text-muted-foreground text-center py-3">در حال بارگذاری...</p>
      ) : reports.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4 bg-muted/30 rounded-xl">هنوز گزارشی ساخته نشده است</p>
      ) : (
        <div className="space-y-2">
          {reports.map((r) => (
            <div key={r.id} className="card-soft p-3">
              <div className="min-w-0 mb-2">
                <p className="text-sm font-medium truncate">گزارش {r.subject_name} — {r.range_label}</p>
                <p className="text-[11px] text-muted-foreground">
                  {formatPersianDate(r.created_date)} · {(r.total_tasks || 0).toLocaleString("fa-IR")} وظیفه · {(r.completed_tasks || 0).toLocaleString("fa-IR")} تکمیل
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewing(r)}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-brand-orange bg-brand-orange-50 px-3 py-2.5 rounded-lg btn-press"
                >
                  <Eye className="w-4 h-4" /> مشاهده گزارش
                </button>
                <button
                  type="button"
                  onClick={() => saveHtml(r)}
                  disabled={savingId === r.id}
                  className="flex items-center justify-center gap-1 text-xs font-medium text-brand-blue bg-brand-blue-50 px-3 py-2.5 rounded-lg btn-press disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewing && (
        <ReportViewer
          fileUrl={viewing.file_url}
          title={`گزارش ${viewing.subject_name} — ${viewing.range_label}`}
          downloadName={`گزارش-${viewing.subject_name || ""}.html`}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}