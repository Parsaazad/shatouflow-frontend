import React from "react";
import { TASK_STATUSES, PRIORITIES, DEPARTMENTS } from "@/lib/constants";
import { X } from "lucide-react";

function ChipGroup({ label, options, selected, onToggle }) {
  return (
    <div>
      <p className="text-[11px] font-medium text-muted-foreground mb-1.5">{label}</p>
      <div className="flex gap-1.5 flex-wrap">
        {options.map(o => (
          <button
            key={o.value}
            onClick={() => onToggle(o.value)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium btn-press transition-colors ${
              selected.includes(o.value) ? "bg-brand-orange text-white" : "bg-muted text-muted-foreground"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function FilterBar({ statusF, priorityF, deptF, cityF = [], jobScopeF = [], cityOptions = [], jobScopeOptions = [], onChange, onClear }) {
  const toggle = (key, list) => (value) => {
    const next = list.includes(value) ? list.filter(v => v !== value) : [...list, value];
    onChange(key, next);
  };
  const hasFilters = statusF.length > 0 || priorityF.length > 0 || deptF.length > 0 || cityF.length > 0 || jobScopeF.length > 0;

  return (
    <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 space-y-3 fade-in">
      <ChipGroup label="وضعیت" options={TASK_STATUSES} selected={statusF} onToggle={toggle("status", statusF)} />
      <ChipGroup label="اولویت" options={PRIORITIES} selected={priorityF} onToggle={toggle("priority", priorityF)} />
      <ChipGroup label="دپارتمان" options={DEPARTMENTS} selected={deptF} onToggle={toggle("dept", deptF)} />
      {cityOptions.length > 0 && (
        <ChipGroup label="شهر" options={cityOptions} selected={cityF} onToggle={toggle("city", cityF)} />
      )}
      {jobScopeOptions.length > 0 && (
        <ChipGroup label="حیطه شغلی" options={jobScopeOptions} selected={jobScopeF} onToggle={toggle("job_scope", jobScopeF)} />
      )}
      {hasFilters && (
        <button onClick={onClear} className="flex items-center gap-1 text-xs text-error font-medium btn-press">
          <X className="w-3.5 h-3.5" /> پاک‌کردن فیلترها
        </button>
      )}
    </div>
  );
}