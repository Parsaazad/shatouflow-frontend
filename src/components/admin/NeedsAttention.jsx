import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, AlertOctagon, UserX, CalendarX, ChevronLeft, CheckCircle } from "lucide-react";
import { getPriorityConfig, formatPersianDate } from "@/lib/constants";

const ALERT_CONFIG = {
  overdue: { icon: AlertTriangle, label: "تأخیر", color: "bg-red-50 text-red-600 border-red-200" },
  blocked: { icon: AlertOctagon, label: "مسدود", color: "bg-orange-50 text-orange-600 border-orange-200" },
  no_assignee: { icon: UserX, label: "بدون مسئول", color: "bg-slate-50 text-slate-600 border-slate-200" },
  no_deadline: { icon: CalendarX, label: "بدون ددلاین", color: "bg-blue-50 text-blue-600 border-blue-200" },
};

export default function NeedsAttention({ items }) {
  if (!items || items.length === 0) {
    return (
      <div className="card-soft p-4">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle className="w-4 h-4 text-green-500" />
          <h3 className="font-bold text-sm">نیازمند توجه الان</h3>
        </div>
        <p className="text-sm text-muted-foreground text-center py-4">مورد نیازمند توجه فوری یافت نشد</p>
      </div>
    );
  }
  return (
    <div className="card-soft p-3 lg:p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-brand-orange" />
          <h3 className="font-bold text-sm">نیازمند توجه الان</h3>
        </div>
        <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{items.length.toLocaleString("fa-IR")} مورد</span>
      </div>
      <div className="space-y-2">
        {items.slice(0, 8).map((item, i) => {
          const cfg = ALERT_CONFIG[item.alertType] || ALERT_CONFIG.no_assignee;
          const prio = getPriorityConfig(item.priority);
          return (
            <Link
              key={item.id || i}
              to={`/tasks/${item.id}`}
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-colors group"
            >
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${cfg.color}`}>
                <cfg.icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-muted-foreground">{item.assigned_to_name || "بدون مسئول"}</span>
                  {item.deadline && <span className="text-[10px] text-muted-foreground/60">• {formatPersianDate(item.deadline)}</span>}
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${prio.bg} ${prio.text}`}>{prio.label}</span>
                </div>
              </div>
              <ChevronLeft className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}