import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Check, Download, Loader2 } from "lucide-react";

function downloadBase64(filename, content) {
  const binary = atob(content);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "report.xlsx";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReportCard({ data }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const card = data || {};
  const lines = card.lines || [];
  const preview = card.preview || [];

  const download = async () => {
    if (!card.query || loading) return;
    setLoading(true);
    setError("");
    const res = await base44.functions.invoke("assistantCommand", { action: "export", query: card.query }, { timeout: 60000 });
    if (!res.ok || res.data?.error || !res.data?.content_base64) {
      setError(res.data?.error || "ساخت فایل انجام نشد.");
      setLoading(false);
      return;
    }
    downloadBase64(res.data.filename, res.data.content_base64);
    setLoading(false);
  };

  return (
    <div className="bg-card text-card-foreground rounded-2xl border border-border/60 shadow-sm overflow-hidden w-full min-w-0 max-w-full">
      <div className="px-3 sm:px-4 py-3 bg-brand-blue-50">
        <div className="text-sm font-semibold text-brand-blue">{card.title}</div>
        <div className="text-[11px] text-muted-foreground mt-0.5">{card.span}</div>
      </div>
      <div className="px-3 sm:px-4 py-3 flex flex-wrap gap-2">
        <span className="text-[11px] rounded-full bg-muted px-2.5 py-1">{card.total_fa} مورد</span>
        <span className="text-[11px] rounded-full bg-muted px-2.5 py-1">{card.people_fa} نفر</span>
        {card.idle_fa ? <span className="text-[11px] rounded-full bg-muted px-2.5 py-1">{card.idle_fa} نفر بدون مورد</span> : null}
      </div>
      {(card.warnings || []).length > 0 && (
        <div className="mx-4 mb-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 space-y-1">
          {card.warnings.map((warning) => <p key={warning}>{warning}</p>)}
        </div>
      )}
      <div className="px-3 sm:px-4 pb-3 space-y-2">
        {card.rich && lines[0] ? (
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1 max-w-full rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-1 text-[11px] leading-none">
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">{lines[0].name}</span>
            </span>
            <p className="text-xs leading-6 line-clamp-6 break-words">{lines[0].report || lines[0].snippet || "گزارش روزانه ثبت نشده است."}</p>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">وظایف انجام‌شده</p>
              {(lines[0].tasks || []).length ? (
                <ul className="mt-1 space-y-1">
                  {lines[0].tasks.map((task, index) => (
                    <li key={`${task}-${index}`} className="text-xs">{task}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">وظیفه‌ای در این روز تکمیل نشده است.</p>
              )}
            </div>
          </div>
        ) : null}
        {!card.rich && lines.map((line) => (
          <div key={line.name} className="flex items-start gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 shrink-0 max-w-[46%] rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-1 text-[11px] leading-none">
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">{line.name}</span>
            </span>
            <p className="text-[11px] leading-5 text-muted-foreground min-w-0 line-clamp-2">
              {line.snippet || line.last_result || line.last_customer || "موردی ثبت نشده"}
            </p>
          </div>
        ))}
        {card.more_fa && card.more_fa !== "۰" ? (
          <p className="text-[11px] text-muted-foreground">و {card.more_fa} نفر دیگر در فایل اکسل</p>
        ) : null}
        {preview.map((row) => (
          <div key={`${row.at}-${row.customer}`} className="rounded-xl bg-muted/40 px-3 py-2">
            <div className="text-xs font-medium">{row.customer}</div>
            <div className="text-[11px] text-muted-foreground">{[row.at, row.channel, row.result].filter(Boolean).join(" · ")}</div>
          </div>
        ))}
        {!lines.length && !preview.length ? (
          <p className="text-xs text-muted-foreground">موردی برای این بازه ثبت نشده است.</p>
        ) : null}
      </div>
      {card.excel ? (
        <div className="px-3 sm:px-4 pb-3">
          {error ? <p className="text-[11px] text-red-500 mb-2">{error}</p> : null}
          <button
            type="button"
            onClick={download}
            disabled={loading}
            className="w-full h-11 rounded-xl bg-brand-orange text-white text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            دریافت اکسل
          </button>
        </div>
      ) : null}
    </div>
  );
}
