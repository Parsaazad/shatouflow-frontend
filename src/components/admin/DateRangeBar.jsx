import React from "react";
import { getRangePresets } from "@/lib/adminData";

export default function DateRangeBar({ range, setRange }) {
  const presets = getRangePresets();
  return (
    <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
      {presets.map(p => (
        <button
          key={p.value}
          onClick={() => setRange(p)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap btn-press transition-colors ${
            range.value === p.value ? "bg-brand-orange text-white shadow-sm" : "bg-muted text-muted-foreground"
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}