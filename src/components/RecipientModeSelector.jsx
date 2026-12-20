import React from "react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import UserAvatar from "@/components/UserAvatar";
import { User as UserIcon, Users, AlertCircle } from "lucide-react";

export default function RecipientModeSelector({ mode, onModeChange, users, selectedId, onSelect, currentUser }) {
  const selectedUser = users.find((u) => u.id === selectedId);
  const inactiveSelected = selectedUser && selectedUser.is_active === false;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">مسئول انجام</label>
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-muted/50 rounded-xl mb-2">
        <button
          type="button"
          onClick={() => onModeChange("self")}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium btn-press transition-all ${
            mode === "self" ? "bg-card text-brand-blue shadow-sm" : "text-muted-foreground"
          }`}
        >
          <UserIcon className="w-4 h-4" /> برای خودم
        </button>
        <button
          type="button"
          onClick={() => onModeChange("other")}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium btn-press transition-all ${
            mode === "other" ? "bg-card text-brand-orange shadow-sm" : "text-muted-foreground"
          }`}
        >
          <Users className="w-4 h-4" /> برای همکار
        </button>
      </div>

      {mode === "self" ? (
        <div className="flex items-center gap-2 bg-muted/40 rounded-xl px-3 py-2">
          <UserAvatar id={currentUser?.id} name={currentUser?.full_name} src={currentUser?.avatar_url} className="w-8 h-8 rounded-full bg-brand-blue text-white text-xs font-bold" />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{currentUser?.full_name} (خودم)</p>
            <p className="text-[11px] text-muted-foreground truncate">{currentUser?.job_title || currentUser?.department || "—"}</p>
          </div>
        </div>
      ) : (
        <>
          <Select value={selectedId || ""} onValueChange={onSelect}>
            <SelectTrigger className="rounded-xl h-12"><SelectValue placeholder="انتخاب همکار..." /></SelectTrigger>
            <SelectContent>
              {users
                .filter((u) => u.id !== currentUser?.id)
                .map((u) => (
                  <SelectItem key={u.id} value={u.id} disabled={u.is_active === false}>
                    <bdi>{u.full_name}</bdi>{u.is_active === false ? " (غیرفعال)" : ""} — {u.job_title || u.department || "—"}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {selectedUser && !inactiveSelected && (
            <div className="mt-2 flex items-center gap-2 bg-brand-orange/5 border border-brand-orange/20 rounded-xl px-3 py-2">
              <UserAvatar id={selectedUser.id} name={selectedUser.full_name} src={selectedUser.avatar_url} className="w-8 h-8 rounded-full bg-brand-orange text-white text-xs font-bold" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate"><bdi>{selectedUser.full_name}</bdi></p>
                <p className="text-[11px] text-muted-foreground truncate">{selectedUser.job_title || selectedUser.department || "—"}</p>
              </div>
            </div>
          )}
          {inactiveSelected && (
            <div className="mt-2 flex items-center gap-2 text-xs text-error bg-error/10 rounded-xl px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>این کاربر غیرفعال است و امکان ارجاع وظیفه به او وجود ندارد.</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}