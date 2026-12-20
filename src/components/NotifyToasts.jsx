import { BellRing, Check, AlertOctagon, AtSign, UserCheck, Clock3, X } from "lucide-react";

const ICONS = {
  assignment: UserCheck,
  day_task: UserCheck,
  follow_due: Clock3,
  deadline: AlertOctagon,
  delayed: AlertOctagon,
  overdue: AlertOctagon,
  overdu: AlertOctagon,
  blocker: AlertOctagon,
  mention: AtSign,
  completion: Check,
  approval: Check,
  info: BellRing,
  inactive_timer: Clock3,
};

export default function NotifyToasts({ items, onOpen, onDismiss }) {
  if (!items?.length) return null;
  return (
    <div className="fixed top-[calc(4.25rem+env(safe-area-inset-top))] inset-x-0 z-[80] flex flex-col items-center gap-2 px-3 pointer-events-none" dir="rtl">
      {items.map((item) => {
        const Icon = ICONS[item.kind] || BellRing;
        const urgent = item.urgent || item.kind === "deadline" || item.kind === "delayed" || item.kind === "blocker";
        return (
          <div
            key={item.id}
            className={`pointer-events-auto w-full max-w-md notify-drop rounded-2xl shadow-lift border px-3 py-3 flex gap-3 items-start ${
              urgent ? "bg-card border-destructive/30" : "bg-card border-border/70"
            }`}
          >
            <button type="button" onClick={() => onOpen(item)} className="flex-1 min-w-0 flex gap-3 text-right">
              <span className={`w-10 h-10 rounded-xl shrink-0 inline-flex items-center justify-center ${urgent ? "bg-error-soft text-error" : "bg-primary/15 text-primary"}`}>
                <Icon className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-sm leading-5 truncate">{item.title}</span>
                {item.message ? <span className="block text-xs text-muted-foreground leading-5 line-clamp-2 mt-0.5">{item.message}</span> : null}
              </span>
            </button>
            <button type="button" onClick={() => onDismiss(item.id)} className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-xl text-muted-foreground btn-press" aria-label="بستن اعلان">
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
