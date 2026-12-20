import React, { useState } from "react";
import { Download, FileSpreadsheet, FileText, Clock, CheckCircle2, AlertCircle, PauseCircle, Zap, FileEdit, ChevronDown, ChevronUp, Activity } from "lucide-react";
import { exportMemberTxt, exportMemberExcel } from "@/lib/reportExport";
import { useToast } from "@/components/ui/use-toast";
import { logCompatibilityError } from "@/lib/browserCompat";
import DailyReportEntry from "@/components/daily-work/DailyReportEntry";

function faNum(n) {
  return String(n || 0).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

function faDurationShort(seconds) {
  const s = Number(seconds || 0);
  if (s <= 0) return '—';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0 && m > 0) return faNum(h) + 'س ' + faNum(m) + 'د';
  if (h > 0) return faNum(h) + 'س';
  return faNum(m) + 'د';
}

function faDuration(seconds) {
  const s = Number(seconds || 0);
  if (s <= 0) return '—';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0 && m > 0) return faNum(h) + ' ساعت و ' + faNum(m) + ' دقیقه';
  if (h > 0) return faNum(h) + ' ساعت';
  return faNum(m) + ' دقیقه';
}

function faTime(d) {
  if (!d) return '';
  try {
    return new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
  } catch { return ''; }
}

const STATUS_STYLES = {
  'Done': { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50', label: 'تکمیل‌شده' },
  'In Progress': { dot: 'bg-blue-500', text: 'text-blue-700', bg: 'bg-blue-50', label: 'در حال انجام' },
  'Paused': { dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50', label: 'متوقف' },
  'Blocked': { dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50', label: 'مسدود' },
  'To Do': { dot: 'bg-slate-400', text: 'text-slate-600', bg: 'bg-slate-50', label: 'در انتظار' },
  'Delayed': { dot: 'bg-orange-500', text: 'text-orange-700', bg: 'bg-orange-50', label: 'با تأخیر' },
};

const PRESENCE_STYLES = {
  active: { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700', label: 'فعال' },
  idle: { dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700', label: 'غیرفعال' },
  offline: { dot: 'bg-slate-400', badge: 'bg-slate-50 text-slate-600', label: 'آفلاین' },
};

const AVATAR_GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-orange-500 to-red-500',
  'from-purple-500 to-pink-600',
  'from-cyan-500 to-blue-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-violet-500 to-purple-600',
];

function Section({ icon: Icon, title, children, defaultOpen = true, count }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mt-2.5 sm:mt-3">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full text-right group"
      >
        <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-brand-orange/10 flex items-center justify-center shrink-0">
          <Icon className="w-3 sm:w-3.5 sm:h-3.5 h-3 text-brand-orange" />
        </span>
        <span className="text-[11px] sm:text-xs font-bold text-foreground truncate">{title}</span>
        {count != null && (
          <span className="text-[9px] sm:text-[10px] bg-slate-100 rounded-full px-1.5 py-0.5 text-slate-500 font-medium shrink-0">{faNum(count)}</span>
        )}
        <div className="flex-1" />
        <div className="w-5 h-5 rounded-md flex items-center justify-center group-hover:bg-slate-100 transition-colors shrink-0">
          {open ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
        </div>
      </button>
      {open && <div className="mt-2 space-y-1.5">{children}</div>}
    </div>
  );
}

function MiniStat({ value, label }) {
  return (
    <span className="text-[9px] sm:text-[10px] text-muted-foreground flex items-center gap-0.5 shrink-0">
      {label}: <span className="font-medium text-slate-500">{value}</span>
    </span>
  );
}

export default function MemberActivityCard({ member, dateLabel, index }) {
  const [exporting, setExporting] = useState(null);
  const { toast } = useToast();
  const dailyRows = member.daily_reports?.length ? member.daily_reports : (member.daily_report ? [member.daily_report] : []);
  const presence = PRESENCE_STYLES[member.presence?.status] || PRESENCE_STYLES.offline;
  const initials = (member.full_name || '?').split(' ').slice(0, 2).map(w => w[0]).join('');
  const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];

  const handleExcel = () => {
    setExporting('excel');
    try {
      exportMemberExcel(member, dateLabel);
    } catch (e) {
      logCompatibilityError({ error: e, route: "/report-agent", component_name: "MemberActivityCard", feature_name: "exportExcel" });
      toast({ variant: "destructive", title: "دانلود ناموفق بود", description: "لطفاً دوباره تلاش کنید یا از مرورگر دیگری استفاده کنید" });
    }
    setTimeout(() => setExporting(null), 800);
  };

  const handleTxt = () => {
    setExporting('txt');
    try {
      exportMemberTxt({ ...member, daily_reports: dailyRows, daily_report: dailyRows[0] || member.daily_report }, dateLabel);
    } catch (e) {
      logCompatibilityError({ error: e, route: "/report-agent", component_name: "MemberActivityCard", feature_name: "exportTxt" });
      toast({ variant: "destructive", title: "دانلود ناموفق بود", description: "لطفاً دوباره تلاش کنید یا از مرورگر دیگری استفاده کنید" });
    }
    setTimeout(() => setExporting(null), 800);
  };

  return (
    <div className="card-appear card-soft p-3 sm:p-5 overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-2.5 sm:gap-3">
        <div className="relative shrink-0">
          <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold text-sm sm:text-base shadow-lg`}>
            {initials}
          </div>
          <div className={`absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full ${presence.dot} ring-2 ring-white/80`} />
        </div>

        <div className="flex-1 min-w-0 overflow-hidden">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-bold text-[13px] sm:text-base text-foreground truncate min-w-0">{member.full_name}</h3>
            <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-full ${presence.badge} font-medium shrink-0`}>
              {presence.label}
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate mt-0.5">
            {member.department || '—'} {member.job_title ? ` • ${member.job_title}` : ''}
          </p>
          {member.presence?.current_task_title && (
            <div className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-brand-orange mt-1 bg-brand-orange/5 px-2 py-0.5 rounded-lg max-w-full">
              <Activity className="w-3 h-3 shrink-0" />
              <span className="truncate">{member.presence.current_task_title}</span>
            </div>
          )}
        </div>

        <div className="text-left shrink-0">
          <p className="text-[8px] sm:text-[9px] text-slate-300 leading-none mb-0.5">رتبه</p>
          <p className="text-lg sm:text-2xl font-black text-brand-orange leading-none">#{faNum(index + 1)}</p>
        </div>
      </div>

      {/* Stats Grid — 3 columns, compact on mobile */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-3 mt-3 sm:mt-4">
        <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl bg-muted px-2 sm:px-3 py-2 sm:py-2.5 ring-1 ring-slate-100 overflow-hidden">
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-slate-100 text-slate-500 shrink-0">
            <FileEdit className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0 overflow-hidden">
            <p className="text-[13px] sm:text-sm font-bold text-foreground leading-none">{faNum(member.stats.total_tasks)}</p>
            <p className="text-[9px] sm:text-[10px] text-muted-foreground mt-0.5">کل وظایف</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl bg-success-soft px-2 sm:px-3 py-2 sm:py-2.5 ring-1 ring-emerald-100 overflow-hidden">
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-emerald-100 text-emerald-600 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0 overflow-hidden">
            <p className="text-[13px] sm:text-sm font-bold text-emerald-700 leading-none">{faNum(member.stats.completed_tasks)}</p>
            <p className="text-[9px] sm:text-[10px] text-emerald-500 mt-0.5">تکمیل‌شده</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl bg-info-soft px-2 sm:px-3 py-2 sm:py-2.5 ring-1 ring-blue-100 overflow-hidden">
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-blue-100 text-blue-600 shrink-0">
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0 overflow-hidden">
            <p className="text-[11px] sm:text-xs font-bold text-blue-700 leading-tight sm:leading-none">
              <span className="sm:hidden">{faDurationShort(member.stats.active_time_seconds)}</span>
              <span className="hidden sm:inline">{faDuration(member.stats.active_time_seconds)}</span>
            </p>
            <p className="text-[9px] sm:text-[10px] text-blue-500 mt-0.5">زمان فعال</p>
          </div>
        </div>
      </div>

      {/* Secondary stats */}
      {(member.stats.in_progress_tasks > 0 || member.stats.paused_tasks > 0 || member.stats.blocked_tasks > 0 || member.stats.pause_time_seconds > 0) && (
        <div className="flex items-center gap-2 sm:gap-3 mt-2 sm:mt-2.5 flex-wrap">
          {member.stats.in_progress_tasks > 0 && <MiniStat value={faNum(member.stats.in_progress_tasks)} label="در حال انجام" />}
          {member.stats.paused_tasks > 0 && <MiniStat value={faNum(member.stats.paused_tasks)} label="متوقف" />}
          {member.stats.blocked_tasks > 0 && <MiniStat value={faNum(member.stats.blocked_tasks)} label="مسدود" />}
          {member.stats.pause_time_seconds > 0 && <MiniStat value={faDurationShort(member.stats.pause_time_seconds)} label="توقف" />}
        </div>
      )}

      {/* Tasks */}
      {member.tasks?.length > 0 && (
        <Section icon={FileEdit} title="وظایف" count={member.tasks.length}>
          {member.tasks.map((t, i) => {
            const st = STATUS_STYLES[t.status] || STATUS_STYLES['To Do'];
            return (
              <div key={i} className="flex items-start gap-2 rounded-lg sm:rounded-xl bg-muted px-2.5 sm:px-3 py-2 ring-1 ring-slate-100/60 overflow-hidden">
                <div className={`w-2 h-2 rounded-full ${st.dot} mt-1.5 shrink-0`} />
                <div className="flex-1 min-w-0 overflow-hidden">
                  <p className="text-[11px] sm:text-xs text-foreground leading-snug break-words">{t.title}</p>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${st.bg} ${st.text} font-medium shrink-0`}>{t.status_fa}</span>
                    {t.priority_fa && <span className="text-[9px] text-muted-foreground shrink-0">{t.priority_fa}</span>}
                    {t.actual_work_time > 0 && <span className="text-[9px] text-muted-foreground shrink-0">⏱ {t.actual_work_time_fa}</span>}
                    {t.relation === "referred" && t.assigned_to_name && (
                      <span className="text-[9px] text-brand-orange truncate">ارجاع به {t.assigned_to_name}</span>
                    )}
                    {t.relation !== "referred" && t.creator_name && <span className="text-[9px] text-slate-300 truncate">← {t.creator_name}</span>}
                  </div>
                  {t.blocker_notes && (
                    <p className="text-[10px] text-red-500 mt-1 flex items-center gap-1 break-words">
                      <AlertCircle className="w-3 h-3 shrink-0" /> {t.blocker_notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </Section>
      )}

      {/* Daily Report */}
      {dailyRows.length > 0 && (
        <Section icon={FileText} title="گزارش کار روزانه" count={dailyRows.length} defaultOpen={true}>
          {dailyRows.map((r, i) => (
            <DailyReportEntry key={r.id || `${r.report_date}-${i}`} report={r} className="ring-1 ring-slate-100/60 overflow-hidden" />
          ))}
        </Section>
      )}

      {/* Quick Works */}
      {member.quick_works?.length > 0 && (
        <Section icon={Zap} title="کارهای سریع" count={member.quick_works.length} defaultOpen={false}>
          {member.quick_works.map((qw, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg sm:rounded-xl bg-warning-soft px-2.5 sm:px-3 py-2 ring-1 ring-amber-100/60 overflow-hidden">
              <Zap className="w-3 h-3 text-amber-500 shrink-0" />
              <div className="flex-1 min-w-0 overflow-hidden">
                <p className="text-[11px] sm:text-xs text-foreground truncate">{qw.title}</p>
                <p className="text-[9px] text-muted-foreground">
                  {qw.for_whom ? `${qw.for_whom} • ` : ''}{qw.duration_fa}
                </p>
              </div>
            </div>
          ))}
        </Section>
      )}

      {/* Pauses */}
      {member.pauses?.length > 0 && (
        <Section icon={PauseCircle} title="توقف‌ها" count={member.pauses.length} defaultOpen={false}>
          {member.pauses.map((p, i) => (
            <div key={i} className="flex items-start gap-2 rounded-lg sm:rounded-xl bg-warning-soft px-2.5 sm:px-3 py-2 ring-1 ring-amber-100/60 overflow-hidden">
              <PauseCircle className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 overflow-hidden">
                <p className="text-[11px] sm:text-xs text-foreground truncate">{p.task_title || '—'}</p>
                <p className="text-[9px] text-muted-foreground break-words">{p.reason} • {p.duration_fa}</p>
              </div>
            </div>
          ))}
        </Section>
      )}

      {/* Activities */}
      {member.activities?.length > 0 && (
        <Section icon={Activity} title="خط زمانی فعالیت‌ها" count={member.activities.length} defaultOpen={false}>
          {member.activities.slice(0, 12).map((a, i) => (
            <div key={i} className="flex items-start gap-2 rounded-lg sm:rounded-xl bg-muted px-2.5 sm:px-3 py-1.5 ring-1 ring-slate-100/40 overflow-hidden">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-orange mt-1.5 shrink-0" />
              <div className="flex-1 min-w-0 overflow-hidden">
                <p className="text-[10px] sm:text-[11px] text-slate-600 leading-snug">
                  <span className="text-muted-foreground text-[9px] tabular-nums shrink-0">{faTime(a.created_at)}</span>
                  {' — '}
                  {a.action_fa}
                  {a.task_title && <span className="text-muted-foreground"> • {a.task_title}</span>}
                </p>
              </div>
            </div>
          ))}
        </Section>
      )}

      {/* Download buttons — full width on mobile */}
      <div className="flex items-center gap-2 mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-100/80">
        <button
          onClick={handleExcel}
          disabled={exporting !== null}
          className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-[11px] font-medium px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 active:scale-95 transition-all disabled:opacity-50 ring-1 ring-emerald-100"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          دانلود اکسل
        </button>
        <button
          onClick={handleTxt}
          disabled={exporting !== null}
          className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-[11px] font-medium px-3 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 active:scale-95 transition-all disabled:opacity-50 ring-1 ring-blue-100"
        >
          <FileText className="w-3.5 h-3.5" />
          دانلود متن
        </button>
      </div>
    </div>
  );
}