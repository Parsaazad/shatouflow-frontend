import React from "react";
import PersianDatePicker from "@/components/PersianDatePicker";
import { X } from "lucide-react";

export default function DateRangeFilter({ from, to, onChange }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-[11px] font-medium text-muted-foreground">بازه تاریخ ایجاد وظیفه</p>
        {(from || to) && (
          <button onClick={() => { onChange("from", null); onChange("to", null); }} className="flex items-center gap-0.5 text-[11px] text-error btn-press">
            <X className="w-3 h-3" /> حذف بازه
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-[10px] text-muted-foreground mb-1">از تاریخ</p>
          <PersianDatePicker value={from || ""} onChange={v => onChange("from", v)} />
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground mb-1">تا تاریخ</p>
          <PersianDatePicker value={to || ""} onChange={v => onChange("to", v)} />
        </div>
      </div>
    </div>
  );
}