import React, { useState, useMemo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Search, MessageSquare, Plus } from "lucide-react";

const dayLabel = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const today = new Date();
  const yest = new Date(today);
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "امروز";
  if (d.toDateString() === yest.toDateString()) return "دیروز";
  return new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "long", year: "numeric" }).format(d);
};

export default function ChatHistoryDrawer({ open, onOpenChange, conversations, activeId, onSelect, onNewChat }) {
  const [search, setSearch] = useState("");

  const groups = useMemo(() => {
    const filtered = conversations.filter(
      (c) => !search.trim() || c.title?.includes(search) || c.last_message_preview?.includes(search)
    );
    const map = new Map();
    filtered.forEach((c) => {
      const label = dayLabel(c.last_message_at || c.updated_date || c.created_date);
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(c);
    });
    return Array.from(map.entries());
  }, [conversations, search]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[85vw] sm:w-[380px] p-0 flex flex-col pt-safe">
        <SheetHeader className="p-4 pb-2 text-right">
          <SheetTitle className="text-base">تاریخچه گفتگوها</SheetTitle>
        </SheetHeader>
        <div className="px-4 pb-2 space-y-2">
          <button
            onClick={onNewChat}
            className="w-full flex items-center gap-2 justify-center bg-brand-orange text-white rounded-xl py-2.5 text-sm font-medium btn-press"
          >
            <Plus className="w-4 h-4" /> گفتگوی جدید
          </button>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جست‌وجو در گفتگوها..."
              className="pr-9 h-10"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-safe space-y-4">
          {groups.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">گفتگویی یافت نشد</p>
          )}
          {groups.map(([label, convs]) => (
            <div key={label}>
              <h4 className="text-xs font-medium text-muted-foreground mb-2">{label}</h4>
              <div className="space-y-1.5">
                {convs.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onSelect(c)}
                    className={`w-full text-right p-3 rounded-xl border transition-colors ${
                      c.id === activeId ? "border-brand-orange bg-brand-orange-50" : "border-border/60 hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-brand-orange shrink-0" />
                      <span className="text-sm font-medium truncate flex-1">{c.title}</span>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-xs text-muted-foreground truncate flex-1">{c.last_message_preview}</p>
                      <span className="text-[10px] text-muted-foreground shrink-0 mr-2">{c.message_count || 0} پیام</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}