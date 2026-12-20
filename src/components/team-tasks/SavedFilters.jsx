import React, { useState } from "react";
import { Bookmark, BookmarkPlus, X, Check } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";

const STORAGE_KEY = "teamtasks_saved_filters";

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}

export default function SavedFilters({ currentParams, hasActiveFilters, onApply }) {
  const [saved, setSaved] = useState(load);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [pendingName, setPendingName] = useState("");

  const persist = (list) => {
    setSaved(list);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    persist([...saved.filter(s => s.name !== trimmed), { name: trimmed, params: currentParams }]);
    setName("");
    setNaming(false);
  };

  const handleDelete = (n) => persist(saved.filter(s => s.name !== n));

  if (saved.length === 0 && !hasActiveFilters) return null;

  return (
    <div className="mb-3">
      <div className="flex gap-1.5 overflow-x-auto scrollbar-hide items-center">
        {saved.map(s => (
          <span key={s.name} className="flex items-center gap-1 bg-brand-blue-50 text-brand-blue rounded-full pl-1.5 pr-3 py-1 text-[11px] font-medium whitespace-nowrap shrink-0">
            <button onClick={() => onApply(s.params)} className="flex items-center gap-1 btn-press">
              <Bookmark className="w-3 h-3" /> {s.name}
            </button>
            <button onClick={() => setPendingName(s.name)} className="w-4 h-4 rounded-full bg-brand-blue/10 flex items-center justify-center btn-press">
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        ))}
        {hasActiveFilters && !naming && (
          <button onClick={() => setNaming(true)} className="flex items-center gap-1 text-[11px] text-muted-foreground bg-muted rounded-full px-3 py-1 whitespace-nowrap shrink-0 btn-press">
            <BookmarkPlus className="w-3 h-3" /> ذخیره فیلتر فعلی
          </button>
        )}
      </div>
      {naming && (
        <div className="flex gap-1.5 mt-2 fade-in">
          <input
            autoFocus
            value={name}
            onChange={e => setName(e.target.value.slice(0, 30))}
            onKeyDown={e => { if (e.key === "Enter") handleSave(); }}
            placeholder="نام فیلتر (مثلاً وظایف فوری تیم)"
            className="flex-1 bg-muted/50 rounded-xl py-2 px-3 text-xs outline-none focus:ring-2 focus:ring-brand-orange/30"
          />
          <button onClick={handleSave} disabled={!name.trim()} className="bg-brand-orange text-white rounded-xl px-3 btn-press disabled:opacity-50">
            <Check className="w-4 h-4" />
          </button>
          <button onClick={() => { setNaming(false); setName(""); }} className="bg-muted text-muted-foreground rounded-xl px-3 btn-press">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <ConfirmDialog
        open={!!pendingName}
        title="حذف فیلتر ذخیره‌شده"
        message={`فیلتر «${pendingName}» حذف شود؟`}
        onConfirm={() => { handleDelete(pendingName); setPendingName(""); }}
        onCancel={() => setPendingName("")}
      />
    </div>
  );
}