import React, { useState, useEffect } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronRight, ChevronLeft, Calendar as CalIcon, X } from "lucide-react";
import { PERSIAN_MONTHS, PERSIAN_WEEKDAYS_SHORT, getPersianDateParts, getTodayPersian, buildMonthGrid, formatPersianMonthYear } from "@/lib/persianCalendar";
import { cn } from "@/lib/utils";

function formatDisplay(date) {
  if (!date) return "";
  const p = getPersianDateParts(date);
  const time = date.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${p.day.toLocaleString("fa-IR")} ${PERSIAN_MONTHS[p.month - 1]} ${p.year.toLocaleString("fa-IR")} - ${time}`;
}

export default function PersianDatePicker({ value, onChange, placeholder = "انتخاب تاریخ و ساعت" }) {
  const [open, setOpen] = useState(false);
  const initial = value ? getPersianDateParts(new Date(value)) : getTodayPersian();
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const [hour, setHour] = useState(value ? new Date(value).getHours() : 9);
  const [minute, setMinute] = useState(value ? new Date(value).getMinutes() : 0);

  useEffect(() => {
    if (value) {
      const d = new Date(value);
      const p = getPersianDateParts(d);
      setViewYear(p.year);
      setViewMonth(p.month);
      setHour(d.getHours());
      setMinute(d.getMinutes());
    }
  }, [value]);

  const grid = buildMonthGrid(viewYear, viewMonth);
  const selectedDate = value ? new Date(value) : null;
  const selParts = selectedDate ? getPersianDateParts(selectedDate) : null;

  const prevMonth = () => {
    if (viewMonth === 1) { setViewMonth(12); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 12) { setViewMonth(1); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const selectDay = (date) => {
    date.setHours(hour, minute, 0, 0);
    onChange(date.toISOString());
  };

  const changeTime = (h, m) => {
    setHour(h);
    setMinute(m);
    if (value) {
      const d = new Date(value);
      d.setHours(h, m, 0, 0);
      onChange(d.toISOString());
    }
  };

  const selectNow = () => {
    const now = new Date();
    const p = getPersianDateParts(now);
    setViewYear(p.year);
    setViewMonth(p.month);
    setHour(now.getHours());
    setMinute(now.getMinutes());
    onChange(now.toISOString());
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors hover:bg-accent/50 text-right"
        >
          <CalIcon className="w-4 h-4 text-muted-foreground shrink-0" />
          {value ? (
            <span className="flex-1 truncate">{formatDisplay(new Date(value))}</span>
          ) : (
            <span className="flex-1 text-muted-foreground">{placeholder}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 rounded-2xl" align="start">
        <div className="p-3">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <button onClick={nextMonth} className="p-1 rounded-lg hover:bg-muted"><ChevronRight className="w-4 h-4" /></button>
            <span className="text-sm font-medium">{formatPersianMonthYear(viewYear, viewMonth)}</span>
            <button onClick={prevMonth} className="p-1 rounded-lg hover:bg-muted"><ChevronLeft className="w-4 h-4" /></button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {PERSIAN_WEEKDAYS_SHORT.map((d, i) => (
              <div key={i} className="text-center text-xs text-muted-foreground font-medium py-1">{d}</div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-1">
            {grid.map((cell, i) => {
              if (!cell) return <div key={i} />;
              const isSelected = selParts && selParts.year === viewYear && selParts.month === viewMonth && selParts.day === cell.day;
              return (
                <button
                  key={i}
                  onClick={() => selectDay(cell.date)}
                  className={cn(
                    "w-8 h-8 rounded-lg text-sm transition-colors",
                    cell.isToday && !isSelected && "bg-accent text-accent-foreground font-bold",
                    isSelected ? "bg-brand-orange text-white font-bold" : "hover:bg-muted"
                  )}
                >
                  {cell.day.toLocaleString("fa-IR")}
                </button>
              );
            })}
          </div>

          {/* Time selection */}
          <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-border">
            <span className="text-xs text-muted-foreground">ساعت</span>
            <select value={hour} onChange={e => changeTime(parseInt(e.target.value), minute)} className="text-sm border border-input rounded-lg px-2 py-1 bg-transparent">
              {Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{String(i).padStart(2, "0")}</option>)}
            </select>
            <span className="text-xs text-muted-foreground">:</span>
            <select value={minute} onChange={e => changeTime(hour, parseInt(e.target.value))} className="text-sm border border-input rounded-lg px-2 py-1 bg-transparent">
              {Array.from({ length: 60 }, (_, i) => <option key={i} value={i}>{String(i).padStart(2, "0")}</option>)}
            </select>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
            {value ? (
              <button onClick={() => onChange("")} className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1">
                <X className="w-3 h-3" /> پاک کردن
              </button>
            ) : <span />}
            <button onClick={selectNow} className="text-xs font-medium text-brand-orange hover:underline">اکنون</button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}