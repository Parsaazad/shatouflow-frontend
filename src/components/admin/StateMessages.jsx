import React from "react";
import { Link } from "react-router-dom";
import { Loader2, Inbox, AlertCircle } from "lucide-react";

export function KpiCard({ icon: Icon, label, value, sub, color = "blue", to, tooltip }) {
  const colorMap = {
    blue: "bg-brand-blue-50 text-brand-blue",
    orange: "bg-brand-orange-50 text-brand-orange-dark",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    yellow: "bg-yellow-50 text-yellow-600",
    purple: "bg-purple-50 text-purple-600",
    gray: "bg-slate-50 text-slate-600",
  };
  const content = (
    <div className="card-soft p-3 lg:p-4 btn-press transition-shadow hover:shadow-md h-full">
      <div className="flex items-start justify-between mb-2">
        <div className={`w-9 h-9 rounded-xl ${colorMap[color]} flex items-center justify-center`}>
          <Icon className="w-4.5 h-4.5" />
        </div>
        {tooltip && <span className="text-[10px] text-muted-foreground/60" title={tooltip}>؟</span>}
      </div>
      <p className="text-2xl font-bold leading-none mb-1">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {sub && <p className="text-[10px] text-muted-foreground/70 mt-0.5">{sub}</p>}
    </div>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

export function LoadingState({ label = "در حال بارگذاری..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-2">
      <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function EmptyState({ title = "داده‌ای ثبت نشده", message, cta }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
        <Inbox className="w-6 h-6 text-muted-foreground" />
      </div>
      <p className="font-medium text-sm">{title}</p>
      {message && <p className="text-xs text-muted-foreground max-w-xs">{message}</p>}
      {cta}
    </div>
  );
}

export function ErrorState({ message = "خطا در دریافت داده", onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
      <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
        <AlertCircle className="w-6 h-6 text-red-500" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="px-4 py-2 rounded-xl bg-brand-orange text-white text-sm font-medium btn-press">تلاش مجدد</button>
      )}
    </div>
  );
}