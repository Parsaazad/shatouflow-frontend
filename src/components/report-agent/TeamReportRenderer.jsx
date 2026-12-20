import React from "react";
import { Users, CheckCircle2, Clock, FileText, TrendingUp } from "lucide-react";
import MemberActivityCard from "./MemberActivityCard";
import { faText } from "@/lib/faText";

function faNum(n) {
  return String(n || 0).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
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

function faDurationShort(seconds) {
  const s = Number(seconds || 0);
  if (s <= 0) return '—';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0 && m > 0) return faNum(h) + 'س ' + faNum(m) + 'د';
  if (h > 0) return faNum(h) + 'س';
  return faNum(m) + 'د';
}

function SummaryCard({ icon: Icon, value, valueShort, label, bg, iconBg, iconColor, textColor }) {
  return (
    <div className={`rounded-2xl p-2 sm:p-3 ${bg} shadow-soft overflow-hidden`}>
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
          <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${iconColor}`} />
        </div>
        <div className="min-w-0 overflow-hidden">
          <p className={`text-xs sm:text-base font-black leading-tight ${textColor} truncate`}>
            <span className="sm:hidden">{valueShort || value}</span>
            <span className="hidden sm:inline">{value}</span>
          </p>
          <p className="text-[9px] sm:text-[10px] text-white/60 mt-0.5 truncate">{label}</p>
        </div>
      </div>
    </div>
  );
}

export default function TeamReportRenderer({ data }) {
  if (!data || !data.members) return null;
  const { members, team_stats: ts } = data;
  const dateLabel = faText(data.date_label);

  return (
    <div className="w-full min-w-0">
      {/* Team Summary Header */}
      <div className="card-appear rounded-2xl sm:rounded-3xl p-3 sm:p-5 mb-3 bg-gradient-to-br from-brand-blue via-brand-blue-light to-brand-blue-dark shadow-xl shadow-brand-blue/20 overflow-hidden">
        <div className="flex items-center gap-2 mb-2.5 sm:mb-3">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-brand-orange flex items-center justify-center shadow-lg shrink-0">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0 overflow-hidden">
            <h3 className="font-bold text-[13px] sm:text-base text-white truncate">گزارش فعالیت تیم</h3>
            <p className="text-[10px] text-white/60 truncate">{dateLabel}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
          <SummaryCard
            icon={Users}
            value={faNum(ts.total_members)}
            label="کل اعضا"
            bg="bg-white/15"
            iconBg="bg-white/20"
            iconColor="text-white"
            textColor="text-white"
          />
          <SummaryCard
            icon={CheckCircle2}
            value={`${faNum(ts.total_completed)}/${faNum(ts.total_tasks)}`}
            label="وظایف تکمیل‌شده"
            bg="bg-emerald-500/20"
            iconBg="bg-emerald-400/30"
            iconColor="text-emerald-100"
            textColor="text-white"
          />
          <SummaryCard
            icon={Clock}
            value={faDuration(ts.total_active_time)}
            valueShort={faDurationShort(ts.total_active_time)}
            label="زمان فعال تیم"
            bg="bg-blue-500/20"
            iconBg="bg-blue-400/30"
            iconColor="text-blue-100"
            textColor="text-white"
          />
          <SummaryCard
            icon={FileText}
            value={`${faNum(ts.members_with_daily_report)}/${faNum(ts.total_members)}`}
            label="گزارش روزانه ثبت‌شده"
            bg="bg-brand-orange/20"
            iconBg="bg-brand-orange/30"
            iconColor="text-orange-100"
            textColor="text-white"
          />
        </div>

        {/* Presence bar */}
        <div className="flex items-center gap-2 sm:gap-3 mt-2.5 sm:mt-3 text-[9px] sm:text-[10px] text-white/70 flex-wrap">
          <span className="flex items-center gap-1 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            فعال: {faNum(ts.active_now)}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            غیرفعال: {faNum(ts.idle_now)}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            آفلاین: {faNum(ts.offline)}
          </span>
        </div>
      </div>

      {/* Member Cards */}
      <div className="space-y-2.5 sm:space-y-3" role="list" aria-label="کارت‌های فعالیت اعضای تیم">
        {members.map((member, i) => (
          <MemberActivityCard key={member.id} member={member} dateLabel={dateLabel} index={i} />
        ))}
      </div>

      {/* Footer */}
      <div className="text-center mt-3 sm:mt-4 mb-2">
        <p className="text-[10px] text-slate-400">
          {faNum(members.length)} نفر • مرتب بر اساس میزان فعالیت
        </p>
      </div>
    </div>
  );
}