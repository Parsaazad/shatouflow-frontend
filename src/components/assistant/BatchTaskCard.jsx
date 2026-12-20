import React, { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { queryClientInstance } from "@/lib/query-client";
import { Loader2, X, AlertTriangle, CalendarClock } from "lucide-react";

const faNum = (n) => Number(n || 0).toLocaleString("fa-IR");
const fitField = (el) => {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
};
const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : d.toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" });
};

export default function BatchTaskCard({ data, users, onConfirmed, onDismiss }) {
  const [rows, setRows] = useState(() => {
    const titleToGroup = new Map();
    return (data?.items || []).map((item, i) => {
      const title = (item.title || "").trim();
      if (!titleToGroup.has(title)) titleToGroup.set(title, `g${titleToGroup.size}`);
      return { ...item, key: item.key || `r${i}`, groupId: titleToGroup.get(title) };
    });
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const warnings = data?.warnings || [];
  const peopleCount = useMemo(() => new Set(rows.map((r) => r.assigned_to_id || `?${r.spoken || r.key}`)).size, [rows]);
  const taskGroups = useMemo(() => {
    const order = [];
    const map = new Map();
    rows.forEach((row) => {
      const key = row.groupId || row.key;
      if (!map.has(key)) {
        map.set(key, { key, title: row.title || "", rows: [] });
        order.push(map.get(key));
      }
      const group = map.get(key);
      group.rows.push(row);
      group.title = row.title || "";
    });
    return order;
  }, [rows]);

  const update = (key, patch) => {
    setError("");
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  };
  const remove = (key) => setRows((prev) => prev.filter((r) => r.key !== key));
  const addPerson = (group, userId) => {
    const person = users.find((u) => u.id === userId);
    const sample = group.rows[0];
    if (!person || !sample || group.rows.some((row) => row.assigned_to_id === userId)) return;
    setRows((prev) => [...prev, {
      key: `add-${userId}-${group.key}`,
      groupId: group.key,
      title: group.title,
      description: sample.description || "",
      priority: sample.priority || "High",
      task_type: sample.task_type || "Management",
      deadline: sample.deadline || "",
      assigned_to_id: person.id,
      assigned_to_name: person.full_name,
      spoken: "",
    }]);
  };

  const optionsFor = (row) => {
    const ids = new Set((row.candidates || []).map((c) => c.id));
    if (!ids.size) return users;
    return [...users.filter((u) => ids.has(u.id)), ...users.filter((u) => !ids.has(u.id))];
  };

  const handleConfirm = async () => {
    if (!rows.length || loading) return;
    if (rows.some((r) => !r.assigned_to_id || !(r.title || "").trim())) {
      setError("عنوان و مسئول هر نفر باید مشخص باشد.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await base44.functions.invoke("assistantCommand", {
      action: "execute",
      items: rows.map((r) => ({
        title: r.title.trim(),
        description: r.description || "",
        priority: r.priority || "High",
        task_type: r.task_type || "Management",
        deadline: r.deadline || "",
        assigned_to_id: r.assigned_to_id,
      })),
    }, { timeout: 60000 });
    if (!res.ok || res.data?.error) {
      setError(res.data?.error || "ثبت وظایف انجام نشد. دوباره تلاش کنید.");
      setLoading(false);
      return;
    }
    queryClientInstance.invalidateQueries({ queryKey: ["tasks"] });
    queryClientInstance.invalidateQueries({ queryKey: ["activeTask"] });
    setLoading(false);
    onConfirmed?.(res.data);
  };

  return (
    <div className="bg-card text-card-foreground rounded-2xl border border-border/60 shadow-sm overflow-hidden w-full min-w-0 max-w-full">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-border/50">
        <span className="text-[11px] font-medium text-brand-blue">{faNum(taskGroups.length)} وظیفه · {faNum(peopleCount)} نفر</span>
        <span className="text-[10px] text-muted-foreground">اولویت مدیریتی</span>
      </div>

      {warnings.length > 0 && (
        <div className="px-2.5 py-1.5 bg-amber-50 text-[10px] leading-4 text-amber-800 space-y-0.5">
          {warnings.map((w) => (
            <p key={w} className="flex gap-1"><AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />{w}</p>
          ))}
        </div>
      )}

      <ul className="divide-y divide-border/50">
        {rows.length === 0 && (
          <li className="px-2.5 py-3 text-[11px] text-muted-foreground text-center">همه نفرها حذف شدند.</li>
        )}
        {taskGroups.map((group) => {
          const sample = group.rows[0];
          const deadline = formatDate(sample?.deadline);
          const missing = group.rows.filter((row) => !row.assigned_to_id);
          const taken = new Set(group.rows.map((row) => row.assigned_to_id).filter(Boolean));
          const available = users.filter((u) => !taken.has(u.id));
          return (
            <li key={group.key} className="min-w-0 px-3 py-2.5">
              <label className="block min-w-0">
                <span className="block text-[11px] font-medium text-muted-foreground">عنوان</span>
                <textarea
                  rows={1}
                  value={group.title}
                  ref={fitField}
                  onInput={(e) => fitField(e.currentTarget)}
                  onChange={(e) => group.rows.forEach((row) => update(row.key, { title: e.target.value }))}
                  placeholder="عنوان وظیفه"
                  aria-label="عنوان وظیفه"
                  enterKeyHint="done"
                  className="mt-0.5 block w-full min-w-0 resize-none overflow-hidden bg-transparent p-0 text-base font-semibold leading-6 shadow-none outline-none [overflow-wrap:anywhere] touch-manipulation [-webkit-tap-highlight-color:transparent]"
                  style={{ fontSize: 16 }}
                />
              </label>
              <div className="mt-2 min-w-0">
                <span className="block text-[11px] font-medium text-muted-foreground">مسئول</span>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {group.rows.filter((row) => row.assigned_to_id).map((row) => (
                    <span key={row.key} className="inline-flex h-11 max-w-full items-center gap-0.5 rounded-full bg-muted py-1 ps-3 pe-1 text-base font-medium leading-5">
                      <span className="min-w-0 [overflow-wrap:anywhere]">{row.assigned_to_name}</span>
                      <button type="button" onClick={() => remove(row.key)} className="flex h-11 w-11 shrink-0 items-center justify-center touch-manipulation [-webkit-tap-highlight-color:transparent]" aria-label={`حذف ${row.assigned_to_name}`}>
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  ))}
                </div>
                {missing.map((row) => (
                  <select
                    key={row.key}
                    className="mt-1.5 h-11 w-full min-w-0 max-w-full rounded-xl border border-amber-300 bg-amber-50 px-3 text-base shadow-none touch-manipulation"
                    style={{ fontSize: 16 }}
                    value={row.assigned_to_id}
                    aria-label={row.spoken ? `مسئول ${row.spoken}` : "انتخاب مسئول"}
                    onChange={(e) => update(row.key, { assigned_to_id: e.target.value, assigned_to_name: users.find((u) => u.id === e.target.value)?.full_name || "", spoken: "" })}
                  >
                    <option value="">{row.spoken || "مسئول"}</option>
                    {optionsFor(row).map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                ))}
                {available.length > 0 && (
                  <select
                    className="mt-1.5 h-11 w-full min-w-0 max-w-full rounded-xl border border-dashed border-border bg-background px-3 text-base text-muted-foreground shadow-none touch-manipulation"
                    style={{ fontSize: 16 }}
                    value=""
                    aria-label="افزودن نفر"
                    onChange={(e) => { if (e.target.value) addPerson(group, e.target.value); }}
                  >
                    <option value="">افزودن مسئول</option>
                    {available.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                )}
                {deadline && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                    <CalendarClock className="w-3 h-3" />{deadline}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {error && <div className="px-2.5 py-1 text-[10px] text-red-500">{error}</div>}
      <div className="flex gap-1.5 p-1.5">
        <button onClick={onDismiss} disabled={loading} className="flex-1 h-8 text-[11px] font-medium border border-border rounded-lg disabled:opacity-50">
          انصراف
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading || rows.length === 0}
          className="flex-[2] h-8 text-[11px] font-medium bg-brand-orange text-white rounded-lg disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : "تأیید و ارسال"}
        </button>
      </div>
    </div>
  );
}
