import React, { useState } from "react";
import { Loader2 } from "lucide-react";

export default function BrandInterestCard({ data, onDone }) {
  const [state, setState] = useState(data?.already ? "already" : "pending");
  const [error, setError] = useState("");
  const send = async (confirm) => {
    setState("loading");
    setError("");
    const res = await fetch("/api/v1/assistant/brand-interest/commit", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmation_id: data.confirmation_id, confirm }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) { setState("pending"); setError(body?.detail || body?.error || "ثبت انجام نشد."); return; }
    setState(body.cancelled ? "cancelled" : "done");
    onDone?.(body);
  };
  return (
    <section dir="rtl" aria-label="ثبت علاقه به برند" className="w-full min-w-0 rounded-2xl border border-border/60 bg-card p-3 shadow-sm">
      <p className="text-[13px] font-semibold">علاقه به برند</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]">
        <a href={data?.link} className="rounded-full bg-violet-50 px-2 py-0.5 font-medium text-violet-800 hover:underline">{data?.customer_name}</a>
        {data?.city ? <span className="text-muted-foreground">{data.city}</span> : null}
        <span aria-hidden="true">←</span>
        <span className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-800">{data?.brand_label}</span>
      </div>
      {state === "already" ? <p className="mt-2 text-[12px] text-muted-foreground">این علاقه از قبل ثبت شده است.</p> : null}
      {state === "done" ? <p className="mt-2 text-[12px] text-emerald-700" role="status">✓ ثبت شد.</p> : null}
      {state === "cancelled" ? <p className="mt-2 text-[12px] text-muted-foreground">لغو شد.</p> : null}
      {error ? <p className="mt-2 text-[11px] text-red-600" role="alert">{error}</p> : null}
      {state === "pending" || state === "loading" ? (
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={state === "loading"} onClick={() => send(false)} className="h-11 flex-1 rounded-xl border border-border text-[13px]">لغو</button>
          <button type="button" disabled={state === "loading"} onClick={() => send(true)} className="h-11 flex-[2] rounded-xl bg-brand-orange text-[13px] font-semibold text-white disabled:opacity-50">
            {state === "loading" ? <Loader2 className="mx-auto h-4 w-4 animate-spin" aria-label="در حال ثبت" /> : "تأیید و ثبت"}
          </button>
        </div>
      ) : null}
    </section>
  );
}
