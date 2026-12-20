import React from "react";

const colorMap = {
  blue: "bg-brand-blue-50 text-brand-blue",
  orange: "bg-brand-orange-50 text-brand-orange",
  green: "bg-green-50 text-green-600",
  red: "bg-red-50 text-red-600",
  yellow: "bg-yellow-50 text-yellow-600",
  purple: "bg-purple-50 text-purple-600",
};

export default function StatCard({ icon: Icon, label, value, color = "blue", subtitle, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`card-soft p-2.5 sm:p-3.5 ${onClick ? "cursor-pointer btn-press" : ""}`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colorMap[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0 overflow-hidden">
          <p className="text-lg sm:text-xl font-bold leading-tight tabular-nums">{value}</p>
          <p className="text-[11px] text-muted-foreground truncate">{label}</p>
        </div>
      </div>
      {subtitle && <p className="text-[11px] text-muted-foreground mt-1.5">{subtitle}</p>}
    </div>
  );
}