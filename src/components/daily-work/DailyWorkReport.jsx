import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { ClipboardList, Loader2, Printer, Lock, Clock, ChevronLeft, FileText, Eye } from "lucide-react";
import { buildReportHtml } from "@/lib/printReport";
import ReportViewer from "@/components/reports/ReportViewer";
import WorkReportBody, { workReportPreview } from "./WorkReportBody";

function tehranDayLabel(dateStr, options) {
  if (!dateStr) return "";
  const iso = String(dateStr);
  const value = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00+03:30` : iso;
  return new Date(value).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran", ...options });
}

export default function DailyWorkReport() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isManager = user?.role === "manager" || user?.role === "super_admin" || user?.role === "admin";
  const [selectedReport, setSelectedReport] = useState(null);
  const [viewing, setViewing] = useState(false);
  const [viewHtml, setViewHtml] = useState("");

  const queryKey = isManager ? ["dailyWorkReport", "teamReportPage", user?.id] : ["dailyWorkReport", "historyPage", user?.id];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      if (isManager) {
        return await base44.entities.DailyWorkReport.list("-report_date", 300);
      }
      const res = await base44.functions.invoke("employeeAuth", {
        action: "listMyWorkReports",
        employee_id: session.employee_id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data?.reports || [];
    },
    enabled: !!user,
  });

  const reports = data || [];

  const handlePrint = async (report) => {
    const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
    try {
      await base44.functions.invoke("employeeAuth", {
        action: "recordReportPrint",
        employee_id: session.employee_id,
        report_id: report.id,
      });
      queryClient.invalidateQueries({ queryKey });
    } catch (e) { /* ignore */ }
    let all = reports.filter((r) => r.user_id === report.user_id && r.status !== "archived");
    try {
      const rows = await base44.entities.DailyWorkReport.filter({ user_id: report.user_id }, "-report_date", 500);
      if (Array.isArray(rows) && rows.length) all = rows.filter((r) => r.status !== "archived");
    } catch (e) { /* keep the already-loaded list */ }
    setViewHtml(buildReportHtml(report, all));
    setViewing(true);
  };

  return (
    <div className="card-soft p-3 mb-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-brand-orange" />
          {isManager ? "گزارش فعالیت روزانه کارکنان" : "گزارش کارهای روزانه من"}
        </h2>
        <span className="text-[10px] bg-brand-orange-50 text-brand-orange px-1.5 py-0.5 rounded-full">
          {reports.length.toLocaleString("fa-IR")} گزارش
        </span>
      </div>

      <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
        این گزارش‌ها توسط کاربران به‌صورت دستی ثبت شده‌اند و از وظایف رسمی تکمیل‌شده جدا هستند.
      </p>

      {isLoading ? (
        <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : selectedReport ? (
        <div>
          <button onClick={() => setSelectedReport(null)} className="flex items-center gap-1 text-xs text-brand-blue mb-3 font-medium">
            <ChevronLeft className="w-4 h-4" /> بازگشت به فهرست
          </button>
          <div className="border border-border/40 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <div>
                {isManager && <p className="text-sm font-bold">{selectedReport.user_name}</p>}
                <p className="text-xs text-muted-foreground">
                  {tehranDayLabel(selectedReport.report_date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  {selectedReport.created_date ? ` · ثبت ${new Date(selectedReport.created_date).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" })}` : ""}
                </p>
              </div>
              {!selectedReport.is_historical_locked && selectedReport.status !== "historical_locked" ? (
                <span className="text-[10px] bg-brand-orange-50 text-brand-orange px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Clock className="w-3 h-3" /> قابل ویرایش
                </span>
              ) : (
                <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Lock className="w-3 h-3" /> فقط مشاهده
                </span>
              )}
            </div>
            <WorkReportBody html={selectedReport.work_report_text} />
            <button
              onClick={() => handlePrint(selectedReport)}
              className="flex items-center gap-1.5 text-sm bg-brand-blue text-white px-3 py-3 rounded-xl font-medium btn-press mt-3 w-full justify-center"
              style={{ minHeight: "48px" }}
            >
              <Eye className="w-4 h-4" /> مشاهده گزارش
            </button>
          </div>
        </div>
      ) : reports.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4 bg-muted/30 rounded-xl">
          گزارشی ثبت نشده است
        </p>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide">
          {reports.map(r => {
            const isToday = !r.is_historical_locked && r.status !== "historical_locked";
            const { text: preview, isLong } = workReportPreview(r.work_report_text, 150);
            return (
              <div key={r.id} className="border border-border/40 rounded-xl p-2.5 cursor-pointer hover:border-brand-orange/30 transition-colors" onClick={() => setSelectedReport(r)}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    {isManager && <span className="text-xs font-bold truncate">{r.user_name}</span>}
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {tehranDayLabel(r.report_date, { day: "numeric", month: "long", year: "numeric" })}
                    </span>
                  </div>
                  {isToday ? (
                    <span className="text-[10px] bg-brand-orange-50 text-brand-orange px-1.5 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" /> امروز
                    </span>
                  ) : (
                    <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                      <Lock className="w-3 h-3" /> گذشته
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{preview}{isLong ? "…" : ""}</p>
              </div>
            );
          })}
        </div>
      )}

      {viewing && selectedReport && (
        <ReportViewer
          html={viewHtml || buildReportHtml(selectedReport, reports.filter((r) => r.user_id === selectedReport.user_id))}
          title={`گزارش کار ${selectedReport.user_name || ""}`}
          downloadName={`گزارش-کار-${selectedReport.user_name || "روزانه"}.html`}
          onClose={() => { setViewing(false); setViewHtml(""); }}
        />
      )}
    </div>
  );
}