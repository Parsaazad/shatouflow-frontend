import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Users, FileText, Loader2, ClipboardList, Printer, UserX } from "lucide-react";
import { printReport } from "@/lib/printReport";
import { workReportPreview } from "./WorkReportBody";

export default function ManagerDailyWork() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isManager = user?.role === "manager" || user?.role === "admin" || user?.role === "super_admin";

  const { data, isLoading } = useQuery({
    queryKey: ["dailyWorkReport", "team", user?.id],
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "listTeamWorkReports",
        employee_id: session.employee_id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data;
    },
    enabled: !!user && isManager,
  });

  if (!isManager || isLoading) return null;

  const reports = data?.reports || [];
  const stats = data?.stats || { total_reports: 0, submitted_users: 0, not_submitted_count: 0, total_team_members: 0, not_submitted: [] };

  const handlePrint = async (report) => {
    const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
    try {
      await base44.functions.invoke("employeeAuth", {
        action: "recordReportPrint",
        employee_id: session.employee_id,
        report_id: report.id,
      });
      queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "team"] });
    } catch (e) { /* ignore */ }
    printReport(report);
  };

  return (
    <div className="card-soft p-3 mb-4">
      <h2 className="font-bold text-sm mb-3 flex items-center gap-2">
        <ClipboardList className="w-4 h-4 text-brand-orange" />
        گزارش کار روزانه تیم
      </h2>

      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="bg-success-soft rounded-xl p-2.5 text-center">
          <Users className="w-4 h-4 text-success mx-auto mb-1" />
          <p className="font-bold text-lg leading-none">{stats.submitted_users.toLocaleString("fa-IR")}</p>
          <p className="text-xs text-success mt-1 leading-5">گزارش امروز را داده‌اند</p>
        </div>
        <div className="bg-warning-soft rounded-xl p-2.5 text-center">
          <UserX className="w-4 h-4 text-warning mx-auto mb-1" />
          <p className="font-bold text-lg leading-none">{stats.not_submitted_count.toLocaleString("fa-IR")}</p>
          <p className="text-xs text-warning mt-1 leading-5">هنوز گزارش نداده‌اند</p>
        </div>
        <div className="bg-brand-blue-50 rounded-xl p-2.5 text-center">
          <FileText className="w-4 h-4 text-brand-blue mx-auto mb-1" />
          <p className="font-bold text-lg">{stats.total_reports.toLocaleString("fa-IR")}</p>
          <p className="text-[10px] text-muted-foreground">کل گزارش‌ها</p>
        </div>
      </div>

      {reports.length > 0 && (
        <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-hide">
          {reports.slice(0, 10).map(r => {
            const { text: preview, isLong } = workReportPreview(r.work_report_text, 100);
            return (
              <div key={r.id} className="border border-border/40 rounded-xl p-2.5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold truncate">{r.user_name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{r.department || ""}</span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-1">{preview}{isLong ? "…" : ""}</p>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(r.created_date).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <button
                    onClick={() => handlePrint(r)}
                    className="flex items-center gap-1 text-[10px] text-brand-blue px-2 py-1 rounded hover:bg-brand-blue-50 transition-colors"
                  >
                    <Printer className="w-3 h-3" /> چاپ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {stats.not_submitted && stats.not_submitted.length > 0 && (
        <div className="mt-2 pt-2 border-t border-border/40">
          <p className="text-[10px] text-muted-foreground mb-1.5">کارکنانی که امروز ثبت نکرده‌اند:</p>
          <div className="flex flex-wrap gap-1.5">
            {stats.not_submitted.slice(0, 8).map(u => (
              <span key={u.id} className="text-[10px] bg-muted/50 text-muted-foreground px-2 py-0.5 rounded-full">
                {u.full_name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}