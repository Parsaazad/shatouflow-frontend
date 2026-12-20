import React, { useState, useMemo } from "react";
import { Search, X, ChevronDown, ChevronUp, UserPlus } from "lucide-react";
import { COLLABORATOR_ROLES, DEFAULT_COLLABORATOR_ROLE, getRoleConfig } from "@/lib/collaboratorConstants";
import UserAvatar from "@/components/UserAvatar";

const AVATAR_GRADIENTS = [
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-red-500",
  "from-purple-500 to-pink-600",
  "from-cyan-500 to-blue-600",
  "from-rose-500 to-pink-600",
];

export default function CollaboratorPicker({ users, selected, onChange, currentUser, selfUserId }) {
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState("");

  const excludeIds = useMemo(() => {
    const ids = new Set(selected.map(c => c.user_id));
    if (selfUserId) ids.add(selfUserId);
    return ids;
  }, [selected, selfUserId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users || []).filter(u => {
      if (excludeIds.has(u.id)) return false;
      if (!u.is_active && u.is_active !== undefined) return false;
      if (!q) return true;
      return (u.full_name || "").toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q);
    });
  }, [users, search, excludeIds]);

  const addCollaborator = (user) => {
    onChange([...selected, {
      user_id: user.id,
      user_name: user.full_name,
      role: DEFAULT_COLLABORATOR_ROLE,
      note: "",
    }]);
    setSearch("");
  };

  const removeCollaborator = (userId) => {
    onChange(selected.filter(c => c.user_id !== userId));
  };

  const updateCollaborator = (userId, field, value) => {
    onChange(selected.map(c => c.user_id === userId ? { ...c, [field]: value } : c));
  };

  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-3 hover:bg-muted/40 transition-colors"
      >
        <div className="w-8 h-8 rounded-lg bg-brand-orange/10 flex items-center justify-center shrink-0">
          <UserPlus className="w-4 h-4 text-brand-orange" />
        </div>
        <div className="flex-1 text-right min-w-0">
          <p className="text-sm font-medium">همکاران این تسک</p>
          <p className="text-[10px] text-muted-foreground">
            {selected.length > 0 ? `${selected.length} همکار انتخاب شده` : "اختیاری — برای کارهای مشارکتی"}
          </p>
        </div>
        {selected.length > 0 && (
          <span className="text-[10px] bg-brand-orange/10 text-brand-orange rounded-full px-2 py-0.5 font-medium shrink-0">
            {selected.length}
          </span>
        )}
        <div className="shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-3 fade-in">
          {/* Selected collaborators */}
          {selected.length > 0 && (
            <div className="space-y-2">
              {selected.map((c, i) => {
                const role = getRoleConfig(c.role);
                const gradient = AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length];
                return (
                  <div key={c.user_id} className="rounded-xl bg-card text-card-foreground border border-border/50 p-2.5 stagger-item">
                    <div className="flex items-center gap-2 mb-2">
                      <UserAvatar id={c.user_id} name={c.user_name} className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gradient} text-white text-xs font-bold`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{c.user_name}</p>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${role.badge} font-medium`}>{role.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCollaborator(c.user_id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-error/10 hover:text-error transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex gap-1.5 flex-wrap mb-2">
                      {COLLABORATOR_ROLES.map(r => (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => updateCollaborator(c.user_id, "role", r.value)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-medium btn-press transition-all ${
                            c.role === r.value ? `${r.badge} ring-1 ring-current/20` : "bg-muted/40 text-muted-foreground"
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={c.note || ""}
                      onChange={e => updateCollaborator(c.user_id, "note", e.target.value)}
                      placeholder="توضیح برای همکار (اختیاری)..."
                      className="w-full text-[11px] bg-muted/30 rounded-lg px-2.5 py-1.5 outline-none focus:ring-1 focus:ring-brand-orange/30"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="نام همکار را جستجو کنید..."
              className="w-full h-10 bg-card rounded-xl pr-9 pl-3 text-sm border border-border/50 outline-none focus:ring-2 focus:ring-brand-orange/20"
            />
          </div>

          {/* User list */}
          {search.trim() && (
            <div className="max-h-48 overflow-y-auto space-y-1">
              {filtered.length > 0 ? (
                filtered.map(u => (
                  <div
                    key={u.id}
                    className="flex items-center gap-2 p-2 rounded-xl hover:bg-muted/50 transition-colors"
                  >
                    <UserAvatar id={u.id} name={u.full_name} src={u.avatar_url} className="w-8 h-8 rounded-lg bg-brand-blue/10 text-brand-blue text-xs font-bold" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{u.full_name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{u.department || u.email || ""}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addCollaborator(u)}
                      className="flex items-center gap-1 text-[10px] bg-brand-orange text-white px-3 py-2 rounded-lg btn-press font-medium shrink-0 touch-target"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      تایید و افزودن
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-center text-[11px] text-muted-foreground py-3">همکاری یافت نشد</p>
              )}
            </div>
          )}

          {!search.trim() && selected.length === 0 && (
            <p className="text-center text-[11px] text-muted-foreground py-2">برای افزودن همکار، نام او را جستجو کنید</p>
          )}
        </div>
      )}
    </div>
  );
}