import React from "react";
import { ChevronDown, Check } from "lucide-react";

export default function FilterChip({ label, value, options, onChange, icon: Icon, active = false }) {
  const [open, setOpen] = React.useState(false);

  const selectedLabel = value ? (options?.find(o => o.value === value)?.label || value) : label;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`relative z-50 flex items-center gap-1.5 px-3 min-h-11 rounded-full text-xs font-medium btn-press whitespace-nowrap [&_svg]:pointer-events-none ${
          active ? "bg-brand-blue text-white" : "bg-muted text-muted-foreground"
        }`}
      >
        {Icon && <Icon className="w-3.5 h-3.5" />}
        <span>{selectedLabel}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 mt-1 bg-card text-card-foreground rounded-xl border border-border/60 shadow-lg min-w-[140px] py-1 max-h-60 overflow-y-auto fade-in right-0">
            <button
              onClick={() => { onChange(""); setOpen(false); }}
              className="w-full text-right px-3 py-2 text-xs hover:bg-muted text-muted-foreground flex items-center justify-between"
            >
              <span>همه</span>
              {!value && <Check className="w-3.5 h-3.5 text-brand-orange" />}
            </button>
            {options?.map(opt => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className="w-full text-right px-3 py-2 text-xs hover:bg-muted flex items-center justify-between"
              >
                <span>{opt.label}</span>
                {value === opt.value && <Check className="w-3.5 h-3.5 text-brand-orange" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}