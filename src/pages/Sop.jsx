import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { Loader2, Plus, Save, Trash2, ClipboardCheck } from "lucide-react";

async function sopFetch(path, options = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "رویه شغلی در دسترس نیست");
  return data;
}

function emptyItem() {
  return { title: "", detail: "", score: "" };
}

function Score({ value }) {
  if (value == null || value === "") return <span className="text-xs text-muted-foreground">بدون نمره</span>;
  return <span className="text-sm font-bold text-primary">{Number(value).toLocaleString("fa-IR")}</span>;
}

function ReadSop({ sop }) {
  const items = sop?.items || [];
  const hasText = Boolean((sop?.overview || "").trim() || items.length);
  if (!hasText) {
    return <p className="text-sm text-muted-foreground leading-7">هنوز رویه شغلی برای شما نوشته نشده است.</p>;
  }
  return (
    <div className="space-y-3">
      {sop.overview ? (
        <article className="card-soft p-4">
          <h2 className="text-sm font-bold mb-2">متن کلی</h2>
          <p className="text-sm leading-7 whitespace-pre-wrap break-words">{sop.overview}</p>
        </article>
      ) : null}
      {items.map((item, index) => (
        <article key={`${item.title}-${index}`} className="card-soft p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-sm font-bold leading-6">{item.title}</h3>
            <Score value={item.score} />
          </div>
          {item.detail ? <p className="text-sm text-muted-foreground leading-7 whitespace-pre-wrap break-words mt-2">{item.detail}</p> : null}
        </article>
      ))}
      {sop.average_score != null && (
        <p className="text-sm text-foreground">میانگین نمره‌ها: <span className="font-bold text-primary">{Number(sop.average_score).toLocaleString("fa-IR")}</span></p>
      )}
    </div>
  );
}

export default function Sop() {
  const { user } = useAuth();
  const [home, setHome] = useState(null);
  const [selectedId, setSelectedId] = useState("");
  const [overview, setOverview] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");

  const loadOne = async (id) => {
    const data = await sopFetch(`/api/v1/sop/${id}`);
    const sop = data.sop || {};
    setOverview(sop.overview || "");
    setItems((sop.items || []).map((item) => ({ ...item, score: item.score ?? "" })));
  };

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const data = await sopFetch("/api/v1/sop");
        if (cancel) return;
        setHome(data);
        if (data.can_edit) {
          const first = data.people?.[0]?.id || "";
          setSelectedId(first);
          if (first) await loadOne(first);
        }
      } catch (err) {
        if (!cancel) setError(err.message);
      }
      if (!cancel) setLoading(false);
    })();
    return () => { cancel = true; };
  }, []);

  const people = useMemo(() => {
    const list = home?.people || [];
    const text = query.trim();
    if (!text) return list;
    return list.filter((person) => `${person.full_name} ${person.job_title} ${person.department}`.includes(text));
  }, [home, query]);

  const choose = async (id) => {
    setSelectedId(id);
    setError("");
    setNotice("");
    try {
      await loadOne(id);
    } catch (err) {
      setError(err.message);
    }
  };

  const save = async () => {
    if (!selectedId) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await sopFetch(`/api/v1/sop/${selectedId}`, {
        method: "PUT",
        body: JSON.stringify({
          overview,
          items: items.map((item) => ({ ...item, score: item.score === "" ? null : item.score })),
        }),
      });
      setNotice("رویه شغلی ذخیره شد.");
      const data = await sopFetch("/api/v1/sop");
      setHome(data);
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  };

  if (loading) {
    return <div className="py-16 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  if (!home?.can_edit) {
    return (
      <div className="py-4 sm:py-6 max-w-3xl">
        <h1 className="text-xl font-bold mb-1 flex items-center gap-2"><ClipboardCheck className="w-5 h-5 text-primary" /> رویه شغلی من</h1>
        <p className="text-sm text-muted-foreground mb-4">{user?.full_name}</p>
        {error ? <p className="text-sm text-destructive mb-3">{error}</p> : null}
        <ReadSop sop={home?.sop} />
      </div>
    );
  }

  return (
    <div className="py-4 sm:py-6 md:h-[calc(100dvh-7rem)] md:min-h-0 md:overflow-hidden md:flex md:gap-4">
      <aside className="md:w-72 md:shrink-0 md:min-h-0 md:flex md:flex-col mb-4 md:mb-0">
        <h1 className="text-lg font-bold mb-2">رویه شغلی کارکنان</h1>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="جستجوی نام"
          className="w-full min-h-11 rounded-xl bg-muted px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30 mb-2"
        />
        <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto md:min-h-0 md:flex-1 pb-1">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => choose(person.id)}
              className={`shrink-0 md:shrink text-right rounded-2xl px-3 py-2 min-h-11 min-w-40 md:min-w-0 md:w-full btn-press ${selectedId === person.id ? "bg-primary text-primary-foreground" : "bg-card border border-border/60"}`}
            >
              <span className="block text-sm font-medium truncate">{person.full_name}</span>
              <span className={`block text-[11px] truncate ${selectedId === person.id ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                {person.job_title || person.department || "بدون عنوان"}{person.has_sop ? " · نوشته شده" : ""}
              </span>
            </button>
          ))}
        </div>
      </aside>
      <section className="flex-1 min-w-0 md:min-h-0 md:overflow-y-auto space-y-3">
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {notice ? <p className="text-sm text-success">{notice}</p> : null}
        <article className="card-soft p-4">
          <h2 className="text-sm font-bold mb-2">متن کلی رویه شغلی</h2>
          <textarea
            value={overview}
            onChange={(event) => setOverview(event.target.value)}
            rows={6}
            placeholder="شرح کلی شغل، انتظارها و روش کار را اینجا بنویسید."
            className="w-full rounded-xl bg-muted px-3 py-2 text-sm leading-7 outline-none focus:ring-2 focus:ring-primary/30"
          />
        </article>
        {items.map((item, index) => (
          <article key={index} className="card-soft p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">مورد {(index + 1).toLocaleString("fa-IR")}</p>
              <button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} className="min-h-11 min-w-11 inline-flex items-center justify-center text-destructive btn-press" aria-label="حذف مورد">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <input
              value={item.title}
              onChange={(event) => setItems(items.map((row, i) => i === index ? { ...row, title: event.target.value } : row))}
              placeholder="عنوان مورد شغلی"
              className="w-full min-h-11 rounded-xl bg-muted px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            />
            <textarea
              value={item.detail}
              onChange={(event) => setItems(items.map((row, i) => i === index ? { ...row, detail: event.target.value } : row))}
              rows={3}
              placeholder="شرح دقیق این بخش از شغل"
              className="w-full rounded-xl bg-muted px-3 py-2 text-sm leading-7 outline-none focus:ring-2 focus:ring-primary/30"
            />
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground shrink-0">نمره از ۱۰۰</span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={item.score}
                onChange={(event) => setItems(items.map((row, i) => i === index ? { ...row, score: event.target.value } : row))}
                className="w-28 min-h-11 rounded-xl bg-muted px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </label>
          </article>
        ))}
        <div className="flex flex-col sm:flex-row gap-2">
          <button type="button" onClick={() => setItems([...items, emptyItem()])} className="min-h-11 sm:flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-muted text-sm font-medium btn-press">
            <Plus className="w-4 h-4" /> افزودن مورد
          </button>
          <button type="button" onClick={save} disabled={saving || !selectedId} className="min-h-11 sm:flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium btn-press disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} ذخیره رویه شغلی
          </button>
        </div>
      </section>
    </div>
  );
}
