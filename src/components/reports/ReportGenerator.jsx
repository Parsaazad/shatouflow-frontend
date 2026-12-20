import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { fetchUsers } from "@/lib/fetchUsers";
import PersianDatePicker from "@/components/PersianDatePicker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Loader2, Eye, AlertCircle } from "lucide-react";
import ReportViewer from "@/components/reports/ReportViewer";

const PRESETS = [
  { key: "today", label: "امروز" },
  { key: "yesterday", label: "دیروز" },
  { key: "2days", label: "۲ روز اخیر" },
  { key: "7days", label: "۷ روز اخیر" },
  { key: "14days", label: "۱۴ روز اخیر" },
  { key: "30days", label: "۱ ماه اخیر" },
  { key: "custom", label: "بازه دلخواه" },
];

const presetRange = (key) => {
  const now = new Date();
  const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  if (key === "today") return { start: dayStart(now), end: now, label: "امروز" };
  if (key === "yesterday") {
    const y = dayStart(now); y.setDate(y.getDate() - 1);
    return { start: y, end: dayStart(now), label: "دیروز" };
  }
  if (key === "2days") {
    const s = dayStart(now); s.setDate(s.getDate() - 1);
    return { start: s, end: now, label: "۲ روز اخیر" };
  }
  if (key === "7days") {
    const s = dayStart(now); s.setDate(s.getDate() - 6);
    return { start: s, end: now, label: "۷ روز اخیر" };
  }
  if (key === "14days") {
    const s = dayStart(now); s.setDate(s.getDate() - 13);
    return { start: s, end: now, label: "۱۴ روز اخیر" };
  }
  if (key === "30days") {
    const s = dayStart(now); s.setDate(s.getDate() - 29);
    return { start: s, end: now, label: "۱ ماه اخیر" };
  }
  return null;
};

export default function ReportGenerator({ onGenerated, heading = "گزارش HTML پرووایدر" }) {
  const { user } = useAuth();
  const canPickPerson = ["manager", "admin", "super_admin"].includes(user?.role);
  const [preset, setPreset] = useState("today");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [subjectId, setSubjectId] = useState(user?.id);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [viewing, setViewing] = useState(false);
  // v6.8: section head (plain user with direct reports) can report on self, each report, or the whole team.
  const [teamMembers, setTeamMembers] = useState([]);
  useEffect(() => {
    if (user?.role !== "user") return undefined;
    let alive = true;
    fetch("/api/v1/team/members", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive) setTeamMembers(d?.members || []); })
      .catch(() => {});
    return () => { alive = false; };
  }, [user?.role]);
  const isSupervisor = user?.role === "user" && teamMembers.length > 1;

  useEffect(() => {
    if (canPickPerson) {
      fetchUsers().then((all) => {
        const approved = (all || []).filter((u) => u.is_active !== false && u.status !== "pending_approval" && u.status !== "suspended");
        const allowed = user.role === "manager" ? approved.filter((u) => u.department === user.department) : approved;
        setUsers(allowed);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async () => {
    setError("");
    setResult(null);
    let range;
    if (preset === "custom") {
      if (!customStart || !customEnd) { setError("تاریخ شروع و پایان بازه را انتخاب کنید."); return; }
      const start = new Date(customStart); start.setHours(0, 0, 0, 0);
      const end = new Date(customEnd); end.setHours(23, 59, 59, 999);
      range = { start, end, label: "بازه دلخواه" };
      if (range.start >= range.end) { setError("تاریخ شروع باید قبل از تاریخ پایان باشد."); return; }
    } else {
      range = presetRange(preset);
    }
    setLoading(true);
    try {
      const res = await base44.functions.invoke("generateHtmlReport", {
        employee_id: user.id,
        subject_id: subjectId,
        range_start: range.start.toISOString(),
        range_end: range.end.toISOString(),
        range_label: range.label,
        kind: "provider",
      });
      if (res.data?.error) throw new Error(res.data.error);
      setResult({ ...res.data.report, html: res.data.html, file_url: res.data.file_url });
      onGenerated?.(res.data.report);
    } catch (e) {
      setError(e?.response?.data?.error || e.message || "خطا در تولید گزارش. دوباره تلاش کنید.");
    }
    setLoading(false);
  };

  return (
    <div className="card-soft p-4 mb-4">
      <h2 className="font-bold text-sm mb-3 flex items-center gap-2">
        <FileText className="w-4 h-4 text-brand-orange" /> {isSupervisor ? "گزارش من و تیم" : heading}
      </h2>
      <p className="text-[11px] text-muted-foreground mb-3 leading-6">
        خروجی شامل تسک‌های انجام‌شده و پیگیری پزشکان و کلینیک‌هاست؛ مناسب چاپ و ارسال.
      </p>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 mb-2">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPreset(p.key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full whitespace-nowrap btn-press shrink-0 border ${
              preset === p.key ? "bg-brand-orange text-white border-brand-orange" : "bg-muted/60 border-transparent"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {preset === "custom" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
          <div>
            <p className="text-[11px] text-muted-foreground mb-1">از تاریخ</p>
            <PersianDatePicker value={customStart} onChange={setCustomStart} placeholder="شروع بازه" />
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-1">تا تاریخ</p>
            <PersianDatePicker value={customEnd} onChange={setCustomEnd} placeholder="پایان بازه" />
          </div>
        </div>
      )}

      {isSupervisor && (
        <div className="mb-3">
          <p className="text-[11px] text-muted-foreground mb-1">گزارش برای</p>
          <Select value={subjectId} onValueChange={setSubjectId}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="انتخاب شخص" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__team__">کل تیم ({teamMembers.length.toLocaleString("fa-IR")} نفر)</SelectItem>
              <SelectItem value={user.id}>خودم ({user.full_name})</SelectItem>
              {teamMembers.filter((m) => !m.self).map((m) => (
                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {canPickPerson && (
        <div className="mb-3">
          <p className="text-[11px] text-muted-foreground mb-1">گزارش برای</p>
          <Select value={subjectId} onValueChange={setSubjectId}>
            <SelectTrigger className="h-10">
              <SelectValue placeholder="انتخاب شخص" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={user.id}>خودم ({user.full_name})</SelectItem>
              {users.filter((u) => u.id !== user.id).map((u) => (
                <SelectItem key={u.id} value={u.id}>{u.full_name}{u.department ? ` — ${u.department}` : ""}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-destructive/10 text-destructive text-xs flex items-start gap-2" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {result && (
        <div className="mb-3 p-3 rounded-xl bg-green-50 border border-green-200">
          <p className="text-xs text-green-700 mb-3">گزارش با موفقیت ساخته شد: {result.range_label}</p>
          <button
            onClick={() => setViewing(true)}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-white bg-brand-orange px-3 py-3 rounded-lg btn-press"
          >
            <Eye className="w-4 h-4" /> مشاهده گزارش
          </button>
        </div>
      )}

      {viewing && result && (
        <ReportViewer
          html={result.html}
          fileUrl={result.file_url}
          title={`گزارش ${result.subject_name || ""} — ${result.range_label}`}
          downloadName={`گزارش-${result.subject_name || ""}.html`}
          onClose={() => setViewing(false)}
        />
      )}

      <button
        onClick={handleGenerate}
        disabled={loading}
        className="w-full min-h-11 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium btn-press shadow-soft disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {loading ? (<><Loader2 className="w-4 h-4 animate-spin" /> در حال تولید گزارش...</>) : "تولید گزارش"}
      </button>
    </div>
  );
}