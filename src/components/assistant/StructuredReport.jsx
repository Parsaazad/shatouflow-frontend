import React, { useState } from "react";
import { BarChart3, ChevronDown } from "lucide-react";

const FA = (v) => String(v ?? "").replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
const SHOW = 12;

function Section({ sec }) {
  const [open, setOpen] = useState(false);
  const rows = sec.rows || [];
  const items = sec.items || [];
  const total = rows.length || items.length;
  const limit = open ? total : SHOW;
  return (
    <section className="border-t border-border/60 pt-2.5 mt-2.5 first:border-0 first:pt-0 first:mt-0 min-w-0">
      {sec.title ? (
        <h4 className="flex items-center justify-between gap-2 text-[13px] font-semibold mb-1.5">
          <span className="truncate">{sec.title}</span>
          <span className="shrink-0 rounded-full bg-brand-orange/10 text-brand-orange text-[11px] px-2 py-0.5">{FA(sec.count ?? total)}</span>
        </h4>
      ) : null}
      {rows.length > 0 ? (
        <div className="overflow-x-auto max-w-full -mx-1 px-1">
          <table className="w-full text-[12px] border-collapse">
            <thead>
              <tr className="text-muted-foreground">
                {(sec.columns || []).map((c) => (
                  <th key={c} className="text-right font-medium px-1.5 py-1 whitespace-nowrap border-b border-border/60">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((r, i) => (
                <tr key={i} className="odd:bg-muted/40">
                  {r.map((v, j) => (
                    <td key={j} className={`px-1.5 py-1 ${j === 0 || (sec.columns || [])[j] === "نام" ? "whitespace-nowrap" : "whitespace-nowrap tabular-nums"}`}>{FA(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="space-y-1 text-[12.5px] leading-6">
          {items.slice(0, limit).map((it, i) => (
            <li key={i} className="flex gap-1.5 min-w-0"><span className="text-brand-orange shrink-0">•</span><span className="break-words min-w-0">{FA(it)}</span></li>
          ))}
        </ul>
      )}
      {total > SHOW && (
        <button type="button" onClick={() => setOpen(!open)} className="mt-1.5 text-[12px] text-brand-orange inline-flex items-center gap-1">
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
          {open ? "نمایش کمتر" : `نمایش همه (${FA(total)} مورد)`}
        </button>
      )}
    </section>
  );
}

export default function StructuredReport({ report }) {
  if (!report) return null;
  return (
    <div dir="rtl" className="w-full min-w-0 rounded-2xl border border-border bg-card shadow-soft p-3 sm:p-4 text-right">
      <div className="flex items-start gap-2 mb-2">
        <div className="w-7 h-7 rounded-lg bg-brand-orange/10 flex items-center justify-center shrink-0"><BarChart3 className="w-4 h-4 text-brand-orange" /></div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold leading-6 break-words">{report.title || "گزارش"}</h3>
          {report.period ? <p className="text-[11px] text-muted-foreground">{FA(report.period)}</p> : null}
        </div>
      </div>
      {report.summary ? <p className="text-[13px] leading-6 rounded-xl bg-muted/50 px-3 py-2 mb-2.5">{FA(report.summary)}</p> : null}
      {(report.sections || []).map((s, i) => <Section key={i} sec={s} />)}
      {(report.notes || []).length > 0 && (
        <div className="mt-2.5 space-y-1">
          {report.notes.map((n, i) => <p key={i} className="text-[11.5px] text-muted-foreground leading-5">⚠️ {FA(n)}</p>)}
        </div>
      )}
      <p className="mt-2 text-[10px] text-muted-foreground/70">بر اساس داده‌های ثبت‌شده در سامانه</p>
    </div>
  );
}
