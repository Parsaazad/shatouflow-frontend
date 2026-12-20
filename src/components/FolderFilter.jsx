import React, { useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Check, ChevronDown, Folder as FolderIcon, Inbox, Plus, Trash2 } from "lucide-react";

const FOLDER_COLORS = {
  blue: "bg-primary",
  orange: "bg-warning",
  green: "bg-success",
  purple: "bg-muted-foreground",
  red: "bg-error",
  yellow: "bg-warning",
  slate: "bg-muted-foreground",
};

export default function FolderFilter({ activeFolder, onSelectFolder, taskCounts = {} }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  const { data: folders = [] } = useQuery({
    queryKey: ["folders", user?.id],
    queryFn: async () => {
      const own = await base44.entities.Folder.filter({ creator_id: user.id }, "sort_order", 50);
      const shared = await base44.entities.Folder.filter({ is_shared: true }, "sort_order", 50);
      const ownIds = new Set(own.map((f) => f.id));
      return [...own, ...shared.filter((f) => !ownIds.has(f.id))];
    },
    enabled: !!user?.id,
  });

  const active = folders.find((f) => f.id === activeFolder);
  const totalCount = Object.values(taskCounts).reduce((s, c) => s + c, 0);

  const select = (id) => {
    onSelectFolder(id);
    setOpen(false);
    setShowCreate(false);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const created = await base44.entities.Folder.create({
      name: newName.trim(),
      creator_id: user.id,
      creator_name: user.full_name,
      color: "blue",
      sort_order: folders.length,
    });
    setNewName("");
    setShowCreate(false);
    queryClient.invalidateQueries({ queryKey: ["folders"] });
    if (created?.id) onSelectFolder(created.id);
    setOpen(false);
  };

  const handleDelete = (e, folderId) => {
    e.stopPropagation();
    const folder = folders.find((f) => f.id === folderId);
    setPendingDelete(folder || { id: folderId, name: "این پوشه" });
  };

  const confirmDelete = async () => {
    const folderId = pendingDelete?.id;
    setPendingDelete(null);
    if (!folderId) return;
    await base44.entities.Folder.delete(folderId);
    if (activeFolder === folderId) onSelectFolder(null);
    queryClient.invalidateQueries({ queryKey: ["folders"] });
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
  };

  return (
    <>
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) setShowCreate(false); }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="فیلتر پوشه"
          className={`min-h-9 sm:min-h-11 max-w-[9.5rem] sm:max-w-[14rem] inline-flex items-center gap-1.5 px-2.5 sm:px-3 rounded-2xl text-xs sm:text-sm font-medium btn-press shrink-0 ${
            activeFolder ? "neu-inset text-primary" : "neu-raised text-foreground"
          }`}
        >
          <FolderIcon className="w-4 h-4 shrink-0" />
          <span className="truncate">{active ? active.name : "همه پوشه‌ها"}</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-72 p-2 rounded-2xl bg-background text-card-foreground shadow-lift">
        <p className="px-2 py-1.5 text-[11px] font-semibold text-muted-foreground">پوشه</p>
        <button
          type="button"
          onClick={() => select(null)}
          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-sm btn-press ${
            !activeFolder ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-foreground"
          }`}
        >
          <Inbox className="w-4 h-4 shrink-0" />
          <span className="flex-1 text-right">همه وظایف</span>
          <span className="text-[11px] tabular-nums text-muted-foreground">{totalCount.toLocaleString("fa-IR")}</span>
          {!activeFolder && <Check className="w-4 h-4 shrink-0" />}
        </button>
        <div className="max-h-56 overflow-y-auto mt-1">
          {folders.map((f) => (
            <div
              key={f.id}
              role="button"
              tabIndex={0}
              onClick={() => select(f.id)}
              onKeyDown={(e) => { if (e.key === "Enter") select(f.id); }}
              className={`group w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-sm cursor-pointer btn-press ${
                activeFolder === f.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-foreground"
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${FOLDER_COLORS[f.color] || FOLDER_COLORS.blue}`} />
              <span className="flex-1 truncate text-right">{f.name}</span>
              {f.is_shared && <span className="text-[9px] bg-muted text-muted-foreground px-1 rounded">مشترک</span>}
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {(taskCounts[f.id] || 0).toLocaleString("fa-IR")}
              </span>
              <button
                type="button"
                title="حذف پوشه"
                onClick={(e) => handleDelete(e, f.id)}
                className="opacity-0 group-hover:opacity-100 min-h-8 min-w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              {activeFolder === f.id && <Check className="w-4 h-4 shrink-0" />}
            </div>
          ))}
        </div>
        <div className="mt-1 pt-1 border-t border-border">
          {showCreate ? (
            <div className="p-1.5 space-y-1.5">
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreate();
                  if (e.key === "Escape") setShowCreate(false);
                }}
                placeholder="نام پوشه..."
                className="w-full bg-background text-foreground rounded-xl px-3 py-2 text-sm outline-none border border-border focus:ring-2 focus:ring-primary/30"
              />
              <div className="flex gap-1.5">
                <button type="button" onClick={handleCreate} disabled={!newName.trim()} className="flex-1 h-9 rounded-xl bg-primary text-primary-foreground text-xs font-medium btn-press disabled:opacity-50">ایجاد</button>
                <button type="button" onClick={() => setShowCreate(false)} className="h-9 px-3 rounded-xl bg-muted text-foreground text-xs btn-press">انصراف</button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-sm text-muted-foreground hover:bg-muted hover:text-foreground btn-press"
            >
              <Plus className="w-4 h-4" /> پوشه جدید
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
    <ConfirmDialog
      open={!!pendingDelete}
      title="حذف پوشه"
      message={`«${pendingDelete?.name || "این پوشه"}» حذف شود؟`}
      onConfirm={confirmDelete}
      onCancel={() => setPendingDelete(null)}
    />
    </>
  );
}
