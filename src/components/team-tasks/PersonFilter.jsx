import React, { useState } from "react";
import { Search, X, User, ChevronDown } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";

export default function PersonFilter({ members, selectedId, onSelect }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = members.find(m => m.id === selectedId);
  const filtered = members.filter(m => !search || m.full_name?.includes(search.trim()));

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium btn-press border transition-colors w-full ${
          selected ? "bg-brand-blue text-white border-brand-blue" : "bg-card text-foreground border-border"
        }`}
      >
        <User className="w-4 h-4 shrink-0" />
        <span className="flex-1 text-right truncate">{selected ? selected.full_name : "انتخاب فرد (همه افراد)"}</span>
        {selected ? (
          <span onClick={(e) => { e.stopPropagation(); onSelect(null); setOpen(false); }} className="p-0.5 rounded-full hover:bg-white/20">
            <X className="w-4 h-4" />
          </span>
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 mt-1 right-0 left-0 bg-card text-card-foreground rounded-xl border border-border shadow-lg max-h-72 overflow-hidden flex flex-col fade-in">
            <div className="relative p-2 border-b border-border/50">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="جستجوی نام..."
                className="w-full bg-muted/50 rounded-lg py-2 pr-8 pl-3 text-sm outline-none"
              />
            </div>
            <div className="overflow-y-auto flex-1">
              <button onClick={() => { onSelect(null); setOpen(false); setSearch(""); }} className="w-full text-right px-3 py-2.5 text-sm hover:bg-muted/50 btn-press text-muted-foreground">
                همه افراد
              </button>
              {filtered.map(m => (
                <button key={m.id} onClick={() => { onSelect(m.id); setOpen(false); setSearch(""); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-muted/50 btn-press">
                  <UserAvatar id={m.id} name={m.full_name} src={m.avatar_url} className="w-7 h-7 rounded-full bg-brand-blue-50 text-brand-blue text-[10px] font-bold" />
                  <div className="flex-1 text-right min-w-0">
                    <p className="text-sm font-medium truncate">{m.full_name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{[m.job_title, m.department].filter(Boolean).join(" · ")}</p>
                  </div>
                </button>
              ))}
              {filtered.length === 0 && <p className="text-center text-xs text-muted-foreground py-4">فردی یافت نشد</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}