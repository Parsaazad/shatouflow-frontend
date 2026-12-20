import React, { useState } from "react";
import { Loader2, X } from "lucide-react";

const faNum = (n) => Number(n || 0).toLocaleString("fa-IR");
const fitField = (el) => {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
};
const PRIORITY = [
  ["Low", "کم"],
  ["Medium", "متوسط"],
  ["High", "بالا"],
  ["Urgent", "فوری"],
  ["Critical", "بحرانی"],
];

async function post(path, body) {
  const res = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export default function TaskBatchCard({ data, users, onDone, onDismiss }) {
  const [rows, setRows] = useState(() => (data?.tasks || []).map((row) => ({ ...row, picked: !row.blocked })));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const chosen = rows.filter((row) => row.picked && !row.blocked);

  const patch = (index, next) => setRows((prev) => prev.map((row) => (row.index === index ? { ...row, ...next } : row)));

  const commit = async (selected) => {
    if (loading) return;
    setLoading(true);
    setError("");
    const res = await post("/api/v1/assistant/tasks/batch/commit", {
      confirmation_id: data.confirmation_id,
      selected,
      tasks: rows.map((row) => ({
        index: row.index,
        title: row.title,
        assignee_id: row.assignee_id,
        priority: row.priority,
      })),
    });
    setLoading(false);
    if (!res.ok || res.data?.error) {
      setError(res.data?.error || res.data?.detail || "ثبت انجام نشد.");
      return;
    }
    if (res.data?.cancelled) {
      onDismiss?.();
      return;
    }
    setResults(res.data.results || []);
  };

  if (results) {
    return (
      <div className="w-full min-w-0 rounded-2xl border border-border/60 bg-card p-2 text-[12px]">
        {results.map((item) => (
          <div key={item.index} className="flex items-start justify-between gap-2 py-1.5">
            <span className="min-w-0 flex-1 text-base font-medium leading-6 [overflow-wrap:anywhere]">{item.ok ? `✓ ${item.title}` : `✗ ${item.error}`}</span>
            {item.ok && item.link ? <a className="shrink-0 text-brand-orange" href={item.link}>مشاهده</a> : null}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-border/60 bg-card">
      <p className="border-b border-border/50 px-2.5 py-1.5 text-[11px] leading-5 text-muted-foreground">{data?.summary}</p>
      <ul className="divide-y divide-border/50">
        {rows.map((row) => (
          <li key={row.index} className={`px-2.5 py-2 ${row.blocked ? "bg-amber-50/80" : ""}`}>
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 shrink-0"
                checked={row.picked && !row.blocked}
                disabled={row.blocked}
                aria-label={`انتخاب وظیفه ${faNum(row.index + 1)}`}
                onChange={(e) => patch(row.index, { picked: e.target.checked })}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <label className="block min-w-0">
                  <span className="block text-[11px] font-medium text-muted-foreground">عنوان</span>
                  <textarea
                    rows={1}
                    value={row.title}
                    aria-label="عنوان وظیفه"
                    enterKeyHint="done"
                    ref={fitField}
                    onInput={(e) => fitField(e.currentTarget)}
                    onChange={(e) => patch(row.index, { title: e.target.value })}
                    className="mt-0.5 block w-full min-w-0 resize-none overflow-hidden bg-transparent p-0 text-base font-semibold leading-6 shadow-none outline-none [overflow-wrap:anywhere] touch-manipulation [-webkit-tap-highlight-color:transparent]"
                    style={{ fontSize: 16 }}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-1 text-[10px]">
                  <span className="rounded-full bg-muted px-1.5 py-0.5">{row.kind_label}</span>
                  <span className="rounded-full bg-orange-100 px-1.5 py-0.5 text-orange-800">{row.priority_label}</span>
                  <span className="text-muted-foreground">{row.due_label}</span>
                  {row.brand_label ? <span className="text-muted-foreground">{row.brand_label}</span> : null}
                  {row.customer_name ? <span className="text-muted-foreground">{row.customer_name}</span> : null}
                </div>
                <div className="mt-2 min-w-0">
                  <span className="block text-[11px] font-medium text-muted-foreground">مسئول</span>
                  <div className="mt-1 flex min-w-0 items-center gap-1.5">
                  <select
                    aria-label="مسئول وظیفه"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-base shadow-none touch-manipulation"
                    style={{ fontSize: 16 }}
                    value={row.assignee_id || ""}
                    onChange={(e) => {
                      const person = users.find((u) => u.id === e.target.value) || (row.candidates || []).find((u) => u.id === e.target.value);
                      patch(row.index, {
                        assignee_id: e.target.value,
                        assignee_name: person?.full_name || person?.name || "",
                        blocked: !e.target.value,
                        status: e.target.value ? "ok" : row.status,
                      });
                    }}
                  >
                    <option value="">{row.spoken_name ? `انتخاب «${row.spoken_name}»` : "مسئول"}</option>
                    {(row.candidates?.length ? row.candidates : users).map((u) => (
                      <option key={u.id} value={u.id}>{u.full_name || u.name}</option>
                    ))}
                  </select>
                  <button type="button" aria-label="حذف این وظیفه" onClick={() => setRows((prev) => prev.filter((item) => item.index !== row.index))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground touch-manipulation [-webkit-tap-highlight-color:transparent]">
                    <X className="h-4 w-4" />
                  </button>
                  </div>
                </div>
                {row.message ? <p className="text-[10px] leading-4 text-amber-800">{row.message}</p> : null}
                {(row.warnings || []).map((warning) => <p key={warning} className="text-[10px] text-amber-700">{warning}</p>)}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {error ? <p className="px-2.5 py-1 text-[10px] text-red-600">{error}</p> : null}
      <div className="flex gap-1.5 border-t border-border/50 bg-card p-1.5">
        <button type="button" onClick={() => commit([])} disabled={loading} className="h-11 flex-1 rounded-xl border border-border text-[12px]">لغو</button>
        <button type="button" onClick={() => commit(chosen.map((row) => row.index))} disabled={loading || chosen.length === 0} className="h-11 flex-[2] rounded-xl bg-brand-orange text-[12px] font-medium text-white disabled:opacity-50">
          {loading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : `تأیید ${faNum(chosen.length)}`}
        </button>
      </div>
    </div>
  );
}
