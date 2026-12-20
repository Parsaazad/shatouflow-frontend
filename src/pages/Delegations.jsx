import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useNavigate } from "react-router-dom";
import DelegationCard from "@/components/DelegationCard";
import StatCard from "@/components/StatCard";
import { UserCheck, Eye, EyeOff, CheckCircle, ChevronRight } from "lucide-react";

const FILTERS = [
  { value: "all", label: "همه" },
  { value: "unseen", label: "دیده‌نشده" },
  { value: "in_progress", label: "در جریان" },
  { value: "done", label: "تکمیل‌شده" },
];

export default function Delegations() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const isManager = user?.role === "manager" || user?.role === "admin" || user?.role === "super_admin";

  const { data: delegated = [], isLoading } = useQuery({
    queryKey: ["delegations", user?.id, user?.role],
    queryFn: async () => {
      const all = isManager
        ? await base44.entities.Task.list("-created_date", 300)
        : await base44.entities.Task.filter({ creator_id: user.id }, "-created_date", 200);
      return all.filter(t => t.creator_id && t.assigned_to_id && t.creator_id !== t.assigned_to_id);
    },
    enabled: !!user,
  });

  const stats = useMemo(() => ({
    total: delegated.length,
    seen: delegated.filter(t => t.seen_at).length,
    unseen: delegated.filter(t => !t.seen_at && t.status !== "Done").length,
    done: delegated.filter(t => t.status === "Done").length,
  }), [delegated]);

  const filtered = useMemo(() => {
    if (filter === "unseen") return delegated.filter(t => !t.seen_at && t.status !== "Done");
    if (filter === "in_progress") return delegated.filter(t => ["In Progress", "Paused", "Blocked"].includes(t.status));
    if (filter === "done") return delegated.filter(t => t.status === "Done");
    return delegated;
  }, [delegated, filter]);

  return (
    <div className="p-4 pb-24">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground btn-press mb-3">
        <ChevronRight className="w-4 h-4" /> بازگشت
      </button>

      <h1 className="text-xl font-bold mb-0.5">ارجاع وظایف</h1>
      <p className="text-xs text-muted-foreground mb-4">
        {isManager ? "همه وظایف ارجاع‌شده بین اعضای تیم" : "وظایفی که برای همکاران ایجاد کرده‌اید"}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        <StatCard icon={UserCheck} label="کل ارجاع" value={stats.total.toLocaleString("fa-IR")} color="blue" />
        <StatCard icon={Eye} label="دیده‌شده" value={stats.seen.toLocaleString("fa-IR")} color="green" />
        <StatCard icon={EyeOff} label="دیده‌نشده" value={stats.unseen.toLocaleString("fa-IR")} color="orange" />
        <StatCard icon={CheckCircle} label="تکمیل" value={stats.done.toLocaleString("fa-IR")} color="green" />
      </div>

      <div className="flex gap-1.5 mb-4 overflow-x-auto scrollbar-hide">
        {FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap btn-press transition-colors ${
              filter === f.value ? "bg-brand-blue text-white" : "bg-muted text-muted-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-muted/30 rounded-2xl">
          <UserCheck className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">وظیفه ارجاع‌شده‌ای یافت نشد</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(t => <DelegationCard key={t.id} task={t} />)}
        </div>
      )}
    </div>
  );
}