import { useEffect, useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { buildMonthGrid, formatPersianMonthYear, getPersianDateParts, getTodayPersian, PERSIAN_WEEKDAYS_SHORT } from "@/lib/persianCalendar";
import { faDate } from "./format";

function withTime(date, hour, minute) {
  const next = new Date(date);
  next.setHours(hour, minute, 0, 0);
  return next;
}

export default function JalaliDueField({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(value) : null;
  const [draft, setDraft] = useState(() => selected && !Number.isNaN(selected.getTime()) ? selected : withTime(new Date(), 9, 0));
  const parts = getPersianDateParts(draft);
  const [year, setYear] = useState(parts.year);
  const [month, setMonth] = useState(parts.month);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const openPicker = () => {
    const base = value ? new Date(value) : withTime(new Date(Date.now() + 24 * 60 * 60 * 1000), 9, 0);
    const safe = Number.isNaN(base.getTime()) ? new Date() : base;
    const p = getPersianDateParts(safe);
    setDraft(safe);
    setYear(p.year);
    setMonth(p.month);
    setOpen(true);
  };

  const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);
  const draftParts = getPersianDateParts(draft);
  const today = getTodayPersian();

  const shiftMonth = (dir) => {
    if (dir < 0) {
      if (month === 1) { setMonth(12); setYear((y) => y - 1); }
      else setMonth((m) => m - 1);
      return;
    }
    if (month === 12) { setMonth(1); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const pickDay = (date) => {
    setDraft(withTime(date, draft.getHours(), draft.getMinutes()));
  };

  const setClock = (hour, minute) => {
    setDraft(withTime(draft, hour, minute));
  };

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">موعد پیگیری بعدی</span>
      <button type="button" onClick={openPicker} className="flex w-full items-center gap-2 min-h-11 rounded-2xl bg-card px-3 text-sm shadow-soft dark:border dark:border-white/10 btn-press text-right">
        <CalendarIcon className="w-4 h-4 text-primary shrink-0" />
        <span className="flex-1 truncate">{value ? faDate(value) : "انتخاب تاریخ شمسی"}</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[90] bg-black/40 flex items-end sm:items-center justify-center" onClick={() => setOpen(false)} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="موعد پیگیری بعدی"
            className="bg-card text-card-foreground w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-lift p-4 max-h-[92dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-center pt-1 pb-3 sm:hidden"><div className="w-10 h-1 rounded-full bg-muted" /></div>
            <div className="flex items-center justify-between mb-4">
              <button type="button" onClick={() => shiftMonth(-1)} className="min-h-11 min-w-11 rounded-2xl bg-muted inline-flex items-center justify-center btn-press" aria-label="ماه قبل">
                <ChevronRight className="w-5 h-5" />
              </button>
              <h2 className="font-bold text-base">{formatPersianMonthYear(year, month)}</h2>
              <button type="button" onClick={() => shiftMonth(1)} className="min-h-11 min-w-11 rounded-2xl bg-muted inline-flex items-center justify-center btn-press" aria-label="ماه بعد">
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 mb-2">
              {PERSIAN_WEEKDAYS_SHORT.map((day) => (
                <div key={day} className="text-center text-[11px] font-semibold text-muted-foreground py-2">{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {grid.map((cell, index) => {
                if (!cell) return <div key={index} className="aspect-square min-h-11" />;
                const isSelected = draftParts.year === year && draftParts.month === month && draftParts.day === cell.day;
                const isToday = today.year === year && today.month === month && today.day === cell.day;
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => pickDay(cell.date)}
                    className={`aspect-square min-h-11 rounded-2xl text-[13px] font-semibold tabular-nums btn-press ${
                      isSelected ? "bg-primary text-primary-foreground shadow-soft" : isToday ? "bg-primary/15 text-primary" : "text-foreground hover:bg-muted"
                    }`}
                    aria-label={cell.date.toLocaleDateString("fa-IR")}
                    aria-pressed={isSelected}
                  >
                    {cell.day.toLocaleString("fa-IR")}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">ساعت</span>
                <select value={draft.getHours()} onChange={(event) => setClock(Number(event.target.value), draft.getMinutes())} className="w-full min-h-11 rounded-2xl bg-muted px-3 text-sm">
                  {Array.from({ length: 24 }, (_, hour) => (
                    <option key={hour} value={hour}>{hour.toLocaleString("fa-IR", { minimumIntegerDigits: 2 })}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">دقیقه</span>
                <select value={draft.getMinutes()} onChange={(event) => setClock(draft.getHours(), Number(event.target.value))} className="w-full min-h-11 rounded-2xl bg-muted px-3 text-sm">
                  {Array.from({ length: 60 }, (_, minute) => (
                    <option key={minute} value={minute}>{minute.toLocaleString("fa-IR", { minimumIntegerDigits: 2 })}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex gap-2 mt-4">
              <button type="button" onClick={() => setOpen(false)} className="flex-1 min-h-11 rounded-2xl bg-muted font-medium btn-press">انصراف</button>
              <button
                type="button"
                onClick={() => { onChange(draft.toISOString()); setOpen(false); }}
                className="flex-1 min-h-11 rounded-2xl bg-primary text-primary-foreground font-semibold btn-press"
              >
                تأیید
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
