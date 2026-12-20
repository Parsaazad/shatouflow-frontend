import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { X, Loader2, FileText, Download } from "lucide-react";
import { triggerDownload } from "@/lib/reportExport";
import WorkReportBody from "./WorkReportBody";

export default function WeeklyReportButton() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  const generate = async () => {
    setOpen(true);
    setLoading(true);
    setError("");
    setReport(null);
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "buildMyWeeklyReport",
        employee_id: session.employee_id,
      }, { timeout: 60000 });
      if (res.data?.error) throw new Error(res.data.error);
      setReport(res.data);
    } catch (e) {
      setError(e.message || "گزارش هفتگی ساخته نشد. دوباره تلاش کنید.");
    }
    setLoading(false);
  };

  const downloadText = () => {
    if (!report?.text) return;
    const blob = new Blob(["\uFEFF" + report.text], { type: "text/plain;charset=utf-8" });
    triggerDownload(blob, "گزارش-هفتگی.txt");
  };

  const downloadHtml = () => {
    if (!report?.html) return;
    const blob = new Blob([report.html], { type: "text/html;charset=utf-8" });
    triggerDownload(blob, "گزارش-هفتگی.html");
  };

  return (
    <>
      <button
        type="button"
        onClick={generate}
        className="mt-3 w-full min-h-11 flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground font-bold text-sm btn-press"
      >
        <FileText className="w-4 h-4" />
        گزارش هفتگی
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] bg-background text-foreground flex flex-col" style={{ direction: "rtl" }}>
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b bg-card shrink-0" style={{ paddingTop: "calc(0.75rem + env(safe-area-inset-top))" }}>
            <button type="button" onClick={() => setOpen(false)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl btn-press" aria-label="بستن">
              <X className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1 text-center">
              <p className="text-sm font-bold truncate">گزارش هفتگی</p>
              <p className="text-[11px] text-muted-foreground truncate">{user?.full_name}{report?.range_label ? ` · ${report.range_label}` : ""}</p>
            </div>
            <span className="w-11 shrink-0" />
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-4">
              {loading && (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  در حال چیدن کارهای شنبه تا چهارشنبه…
                </div>
              )}
              {error && <p className="text-sm text-destructive text-center py-10">{error}</p>}
              {report && (
                <div className="space-y-3">
                  {(report.days || []).map((day) => (
                    <article key={day.heading} className="card-soft p-4">
                      <h3 className="font-bold text-sm text-primary mb-2">{day.heading}</h3>
                      <p className="text-sm leading-7 whitespace-pre-wrap break-words">{day.paragraph}</p>
                      {day.report_text ? (
                        <div className="mt-3">
                          <p className="text-[11px] text-muted-foreground mb-1">گزارش ثبت‌شده</p>
                          <div className="bg-muted/40 rounded-xl p-3">
                            <WorkReportBody html={day.report_text} />
                          </div>
                        </div>
                      ) : null}
                      {day.tasks?.length > 0 && (
                        <div className="mt-3">
                          <p className="text-[11px] text-muted-foreground mb-1">وظایف تکمیل‌شده</p>
                          <ol className="text-sm leading-7 list-decimal pe-5 space-y-1">
                            {day.tasks.map((title) => <li key={title}>{title}</li>)}
                          </ol>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="border-t bg-card px-4 py-3 shrink-0" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={downloadText}
                disabled={!report?.text}
                className="w-full sm:flex-1 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-muted text-foreground text-sm font-medium btn-press disabled:opacity-50"
              >
                <Download className="w-4 h-4" /> دانلود متن
              </button>
              <button
                type="button"
                onClick={downloadHtml}
                disabled={!report?.html}
                className="w-full sm:flex-1 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium btn-press disabled:opacity-50"
              >
                <Download className="w-4 h-4" /> دانلود HTML
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
