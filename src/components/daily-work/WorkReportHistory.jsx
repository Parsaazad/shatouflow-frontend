import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { X, Loader2, Printer, Lock, Clock, FileText, ChevronLeft } from "lucide-react";
import { printReport } from "@/lib/printReport";
import WorkReportBody, { workReportPreview } from "./WorkReportBody";

export default function WorkReportHistory({ open, onClose }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedReport, setSelectedReport] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["dailyWorkReport", "history", user?.id],
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "listMyWorkReports",
        employee_id: session.employee_id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data?.reports || [];
    },
    enabled: !!user && open,
  });

  const handlePrint = async (report) => {
    const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
    try {
      await base44.functions.invoke("employeeAuth", {
        action: "recordReportPrint",
        employee_id: session.employee_id,
        report_id: report.id,
      });
      queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "history"] });
    } catch (e) { /* ignore */ }
    printReport(report);
  };

  if (!open) return null;

  const reports = data || [];

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="history-title">
      <div className="bg-card text-card-foreground rounded-t-3xl sm:rounded-3xl w-full sm:max-w-lg max-h-[88vh] flex flex-col slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/60 shrink-0">
          <h2 id="history-title" className="font-bold text-base flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-blue" /> سوابق گزارش کار روزانه
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center" aria-label="بستن">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : selectedReport ? (
            <div>
              <button onClick={() => setSelectedReport(null)} className="flex items-center gap-1 text-xs text-brand-blue mb-3 font-medium">
                <ChevronLeft className="w-4 h-4" /> بازگشت به فهرست
              </button>
              <div className="card-soft p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold">
                    {new Date((/^\d{4}-\d{2}-\d{2}$/.test(String(selectedReport.report_date)) ? selectedReport.report_date + "T12:00:00+03:30" : selectedReport.report_date)).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran", weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  </span>
                  <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Lock className="w-3 h-3" /> فقط قابل مشاهده
                  </span>
                </div>
                <WorkReportBody html={selectedReport.work_report_text} />
                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border/40 text-[10px] text-muted-foreground">
                  <span>ثبت: {new Date(selectedReport.created_date).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" })}</span>
                  {selectedReport.updated_date !== selectedReport.created_date && (
                    <span className="text-brand-orange">ویرایش: {new Date(selectedReport.updated_date).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" })}</span>
                  )}
                  <span>نسخه {(selectedReport.revision_number || 1).toLocaleString("fa-IR")}</span>
                </div>
                <button
                  onClick={() => handlePrint(selectedReport)}
                  className="flex items-center gap-1.5 text-xs bg-muted text-foreground px-3 py-2 rounded-lg font-medium btn-press mt-3 w-full justify-center"
                  style={{ minHeight: "40px" }}
                >
                  <Printer className="w-3.5 h-3.5" /> چاپ این گزارش
                </button>
              </div>
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium mb-1">هنوز گزارشی ثبت نکرده‌اید</p>
              <p className="text-xs text-muted-foreground">گزارش‌های روزانه شما در اینجا نمایش داده می‌شوند.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reports.map(r => {
                const isToday = !r.is_historical_locked && r.status !== "historical_locked";
                const { text: preview, isLong } = workReportPreview(r.work_report_text, 120);
                return (
                  <div key={r.id} className="card-soft p-3 cursor-pointer hover:border-brand-orange/30 transition-colors" onClick={() => setSelectedReport(r)}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold">
                        {new Date((/^\d{4}-\d{2}-\d{2}$/.test(String(r.report_date)) ? r.report_date + "T12:00:00+03:30" : r.report_date)).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran", weekday: "long", day: "numeric", month: "long" })}
                      </span>
                      {isToday ? (
                        <span className="text-[10px] bg-brand-orange-50 text-brand-orange px-1.5 py-0.5 rounded-full flex items-center gap-1">
                          <Clock className="w-3 h-3" /> قابل ویرایش
                        </span>
                      ) : (
                        <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full flex items-center gap-1">
                          <Lock className="w-3 h-3" /> فقط مشاهده
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{preview}{isLong ? "…" : ""}</p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
                      <span>ثبت: {new Date(r.created_date).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" })}</span>
                      {r.updated_date !== r.created_date && <span>ویرایش: {new Date(r.updated_date).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" })}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}