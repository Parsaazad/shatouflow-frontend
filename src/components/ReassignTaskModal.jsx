import React, { useState, useEffect } from "react";
import { fetchUsers } from "@/lib/fetchUsers";
import UserAvatar from "@/components/UserAvatar";
import { Loader2, Search, UserCheck, X } from "lucide-react";

export default function ReassignTaskModal({ open, onClose, onReassign, currentAssigneeId, taskTitle }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setSearch("");
    setSelected(null);
    fetchUsers().then(list => {
      setUsers(list.filter(u => u.is_active !== false && u.id !== currentAssigneeId));
      setLoading(false);
    });
  }, [open, currentAssigneeId]);

  const filtered = users.filter(u =>
    !search || u.full_name?.toLowerCase().includes(search.toLowerCase()) || u.job_title?.toLowerCase().includes(search.toLowerCase())
  );

  const handleConfirm = async () => {
    if (!selected) return;
    setSubmitting(true);
    try { await onReassign(selected); } catch (e) { /* ignore */ }
    setSubmitting(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[65] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-6" onClick={onClose}>
      <div
        className="bg-card text-card-foreground rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm max-h-[85vh] flex flex-col slide-up pb-safe"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-border/50">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-brand-blue" />
            ارجاع به همکار
          </h3>
          <button onClick={onClose} className="text-muted-foreground btn-press p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {taskTitle && (
          <div className="px-4 pt-3">
            <p className="text-[11px] text-muted-foreground">وظیفه:</p>
            <p className="text-xs font-medium truncate">{taskTitle}</p>
          </div>
        )}

        <div className="p-3">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
              placeholder="جستجوی نام یا عنوان..."
              className="w-full h-11 bg-muted/50 rounded-xl pr-9 pl-3 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-2 min-h-[120px]">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">همکاری یافت نشد</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map(u => (
                <button
                  key={u.id}
                  onClick={() => setSelected(u)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl btn-press transition-all ${
                    selected?.id === u.id ? "bg-brand-blue-50 ring-1 ring-brand-blue/30" : "hover:bg-muted"
                  }`}
                >
                  <UserAvatar id={u.id} name={u.full_name} src={u.avatar_url} className="w-9 h-9 rounded-full bg-brand-blue text-white text-xs font-bold" />
                  <div className="flex-1 min-w-0 text-right">
                    <p className="text-sm font-medium truncate">{u.full_name}</p>
                    {u.job_title && <p className="text-[11px] text-muted-foreground truncate">{u.job_title}</p>}
                  </div>
                  {selected?.id === u.id && <UserCheck className="w-4 h-4 text-brand-blue shrink-0" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2 p-3 border-t border-border/50">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-muted text-muted-foreground text-sm font-medium btn-press">
            انصراف
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selected || submitting}
            className="flex-1 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-bold btn-press disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
            ارجاع
          </button>
        </div>
      </div>
    </div>
  );
}