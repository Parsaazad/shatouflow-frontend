import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { PlusCircle, Loader2, ClipboardList } from "lucide-react";
import AddWorkReportModal from "./AddWorkReportModal";
import TodayReportCard from "./TodayReportCard";
import WorkReportHistory from "./WorkReportHistory";
import { printReport } from "@/lib/printReport";
import WeeklyReportButton from "./WeeklyReportButton";

export default function TodayWorkSection() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["dailyWorkReport", "today", user?.id],
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "getMyTodayReport",
        employee_id: session.employee_id,
      });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data;
    },
    enabled: !!user,
  });

  const report = data?.report;
  const today = data?.today;

  const handleSaved = () => {
    queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "today"] });
    queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "history"] });
    queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "team"] });
  };

  const handlePrint = async () => {
    if (!report) return;
    const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
    try {
      await base44.functions.invoke("employeeAuth", {
        action: "recordReportPrint",
        employee_id: session.employee_id,
        report_id: report.id,
      });
    } catch (e) { /* ignore */ }
    printReport(report);
  };

  const handleEdit = () => {
    setEditMode(true);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditMode(false);
  };

  return (
    <>
      <div className="mt-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-base flex items-center gap-2">
            کارهای انجام‌شده امروز
          </h2>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : !report ? (
          <div className="card-soft p-5">
            <div className="text-center mb-4">
              <div className="w-12 h-12 rounded-full bg-brand-orange-50 flex items-center justify-center mx-auto mb-3">
                <ClipboardList className="w-6 h-6 text-brand-orange" />
              </div>
              <p className="font-medium text-sm mb-1">هنوز کاری برای امروز ثبت نکرده‌اید</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                کارهایی که امروز انجام داده‌اید را در یک گزارش ثبت کنید.
              </p>
            </div>
            <button
              onClick={() => { setEditMode(false); setShowModal(true); }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-sm btn-press"
              style={{ minHeight: "44px" }}
            >
              <PlusCircle className="w-5 h-5" />
              افزودن کارهای امروز
            </button>
          </div>
        ) : (
          <TodayReportCard
            report={report}
            onEdit={handleEdit}
            onPrint={handlePrint}
            onViewHistory={() => setShowHistory(true)}
          />
        )}
        {data?.weekly?.enabled && <WeeklyReportButton />}
      </div>

      <AddWorkReportModal
        open={showModal}
        onClose={handleCloseModal}
        onSaved={handleSaved}
        editMode={editMode}
        existingReport={editMode ? report : null}
        todayDate={today}
      />

      <WorkReportHistory
        open={showHistory}
        onClose={() => setShowHistory(false)}
      />
    </>
  );
}