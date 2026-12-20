import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { crmApi } from "@/api/base44Client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { FOLLOW_STATUS, faDate } from "@/components/crm/format";
import { FollowUpManage } from "@/components/crm/FollowUpComposer";
import AttachmentPanel, { useAttachments } from "@/components/attachments/Attachments";
import { fetchUsers } from "@/lib/fetchUsers";
import { ChevronLeft, ChevronRight, FileSpreadsheet, Loader2 } from "lucide-react";

const SCOPES = [
  { id: "today", label: "امروز" },
  { id: "overdue", label: "دیرکرد" },
  { id: "upcoming", label: "آینده" },
  { id: "all", label: "همه" },
];

function tehranIsoDate(value) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value || new Date());
}

function shiftIsoDate(iso, days) {
  const [year, month, day] = String(iso).split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

function FollowDailyPanel({ user }) {
  const isManager = ["manager", "admin", "super_admin"].includes(user?.role);
  const [date, setDate] = useState(() => tehranIsoDate());
  const [subjectId, setSubjectId] = useState(isManager ? "all" : user?.id || "");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    if (!isManager && user?.id) setSubjectId(user.id);
  }, [isManager, user?.id]);

  const { data: people = [] } = useQuery({
    queryKey: ["follow-daily-people", user?.id],
    queryFn: async () => {
      const all = await fetchUsers();
      return (all || []).filter((u) => u.is_active !== false && u.status !== "pending_approval" && u.status !== "suspended");
    },
    enabled: isManager && !!user,
  });

  const querySubject = isManager && subjectId && subjectId !== "all" ? subjectId : "";
  const { data, isLoading, isError } = useQuery({
    queryKey: ["follow-daily-report", date, querySubject, user?.id],
    queryFn: async () => {
      const url = new URL("/api/v1/follow-ups/daily-report", window.location.origin);
      url.searchParams.set("date", date);
      if (querySubject) url.searchParams.set("subject_id", querySubject);
      const res = await fetch(url.toString(), { credentials: "include", cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "بارگذاری گزارش روزانه ناموفق بود");
      return json;
    },
    enabled: !!user && !!date,
  });

  const exportExcel = async () => {
    setExporting(true);
    setExportError("");
    try {
      const url = new URL("/api/v1/follow-ups/export.xlsx", window.location.origin);
      url.searchParams.set("date", date);
      if (querySubject) url.searchParams.set("subject_id", querySubject);
      const res = await fetch(url.toString(), { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "خروجی اکسل ساخته نشد");
      }
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const stamp = data?.date_fa || date;
      link.href = href;
      link.download = `پیگیری-${stamp}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(href);
    } catch (err) {
      setExportError(err.message || "خروجی اکسل ساخته نشد");
    }
    setExporting(false);
  };

  const items = Array.isArray(data?.items) ? data.items : [];
  const board = Array.isArray(data?.day_board) ? data.day_board : [];

  return (
    <section className="card-soft p-4 space-y-4" aria-labelledby="follow-daily-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="follow-daily-title" className="text-base font-bold">گزارش روزانه پیگیری</h2>
          <p className="text-sm text-muted-foreground mt-1 leading-6">
            چه کسانی پیگیری شدند، با ترتیب ثبت و تاریخ دقیق فارسی. خروجی اکسل راست‌چین و با فونت وزیرمتن است.
          </p>
        </div>
        <button
          type="button"
          onClick={exportExcel}
          disabled={exporting}
          className="min-h-11 px-4 rounded-2xl bg-primary text-primary-foreground text-sm font-medium btn-press inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
          خروجی اکسل
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setDate((d) => shiftIsoDate(d, -1))} className="min-h-11 min-w-11 rounded-2xl bg-muted inline-flex items-center justify-center btn-press" aria-label="روز قبل">
          <ChevronRight className="w-4 h-4" />
        </button>
        <div className="min-h-11 px-4 rounded-2xl bg-muted/60 flex items-center text-sm font-medium">
          {data?.date_label || "در حال بارگذاری تاریخ…"}
        </div>
        <button type="button" onClick={() => setDate((d) => shiftIsoDate(d, 1))} className="min-h-11 min-w-11 rounded-2xl bg-muted inline-flex items-center justify-center btn-press" aria-label="روز بعد">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => setDate(tehranIsoDate())} className="min-h-11 px-3 rounded-2xl bg-primary/15 text-primary text-sm font-medium btn-press">
          امروز
        </button>
        {isManager ? (
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground whitespace-nowrap">پیگیری‌کننده</span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="min-h-11 rounded-2xl bg-card border border-border/60 px-3 text-sm"
            >
              <option value="all">همه</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>{person.full_name}</option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {data?.stats ? (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-muted p-3">
            <p className="text-lg font-bold tabular-nums">{data.stats.follow_count_fa}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">پیگیری ثبت‌شده</p>
          </div>
          <div className="rounded-2xl bg-muted p-3">
            <p className="text-lg font-bold tabular-nums">{data.stats.customer_count_fa}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">پرونده</p>
          </div>
          <div className="rounded-2xl bg-muted p-3">
            <p className="text-lg font-bold tabular-nums">{data.stats.people_count_fa}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">پیگیری‌کننده</p>
          </div>
        </div>
      ) : null}

      {exportError ? <p className="text-sm text-destructive">{exportError}</p> : null}
      {isError ? <p className="text-sm text-destructive">بارگذاری گزارش روزانه ناموفق بود.</p> : null}
      {isLoading ? <p className="text-sm text-muted-foreground">در حال آماده‌سازی گزارش روز…</p> : null}

      {!isLoading && !items.length ? (
        <p className="text-sm text-muted-foreground">در این روز پیگیری ثبت‌شده‌ای نیست.</p>
      ) : null}

      {items.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl border border-border/60">
          <table className="w-full min-w-[52rem] text-sm text-right">
            <caption className="sr-only">پیگیری‌های ثبت‌شده به ترتیب زمان</caption>
            <thead className="bg-muted/70">
              <tr className="text-[11px] text-muted-foreground">
                <th className="p-3 font-semibold">ردیف</th>
                <th className="p-3 font-semibold">ساعت</th>
                <th className="p-3 font-semibold">طرف پیگیری</th>
                <th className="p-3 font-semibold">کانال</th>
                <th className="p-3 font-semibold">چه اتفاقی افتاد</th>
                <th className="p-3 font-semibold">کار باقی‌مانده</th>
                <th className="p-3 font-semibold">پیگیری‌کننده</th>
                <th className="p-3 font-semibold">مسئول پرونده</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-border/50 align-top">
                  <td className="p-3 tabular-nums">{item.row_no_fa}</td>
                  <td className="p-3 whitespace-nowrap">{item.at_fa}</td>
                  <td className="p-3">
                    <p className="font-medium">{item.customer_name || "بدون مشتری"}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{[item.kind_label, item.customer_city].filter(Boolean).join(" · ")}</p>
                  </td>
                  <td className="p-3 whitespace-nowrap">{item.channel_label}</td>
                  <td className="p-3 leading-6 max-w-[16rem]">{item.happened || "—"}</td>
                  <td className="p-3 leading-6 max-w-[14rem]">{item.remaining || "—"}</td>
                  <td className="p-3">{item.created_by_name || item.assigned_to_name || "—"}</td>
                  <td className="p-3">{item.owner_name || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {isManager ? (
        <div className="space-y-2">
          <h3 className="text-sm font-bold">نمای مدیر برای این روز</h3>
          <p className="text-xs text-muted-foreground leading-6">مسئول پرونده، آخرین پیگیر، و نتیجه آخرین پیگیری هر پرونده.</p>
          {!board.length ? (
            <p className="text-sm text-muted-foreground">پرونده‌ای برای این روز نیست.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border/60">
              <table className="w-full min-w-[48rem] text-sm text-right">
                <thead className="bg-primary/10">
                  <tr className="text-[11px] text-muted-foreground">
                    <th className="p-3 font-semibold">ردیف</th>
                    <th className="p-3 font-semibold">پرونده</th>
                    <th className="p-3 font-semibold">مسئول پرونده</th>
                    <th className="p-3 font-semibold">آخرین پیگیر</th>
                    <th className="p-3 font-semibold">نتیجه آخرین پیگیر</th>
                    <th className="p-3 font-semibold">کار باقی‌مانده</th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((row) => (
                    <tr key={row.customer_id || row.row_no} className="border-t border-border/50 align-top">
                      <td className="p-3 tabular-nums">{row.row_no_fa}</td>
                      <td className="p-3">
                        <p className="font-medium">{row.customer_name}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{[row.kind_label, row.customer_city].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td className="p-3">{row.owner_name}</td>
                      <td className="p-3">
                        <p>{row.last_follower_name}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{row.last_at_fa}</p>
                      </td>
                      <td className="p-3 leading-6 max-w-[16rem]">{row.last_result}</td>
                      <td className="p-3 leading-6 max-w-[14rem]">{row.remaining}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}

export default function FollowUps() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [scope, setScope] = useState("today");
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ["follow-ups", scope],
    queryFn: () => crmApi.followUps(scope),
  });
  const mutate = useMutation({
    mutationFn: ({ id, status }) => crmApi.updateFollowUp(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["follow-ups"] }),
  });
  const attachments = useAttachments("follow_up", (Array.isArray(data) ? data : []).map((f) => f.id));

  return (
    <div className="py-6 space-y-6" dir="rtl">
      <header>
        <h1 className="text-2xl font-bold">صف پیگیری</h1>
        <p className="text-sm text-muted-foreground">پیگیری‌های پزشکان و کلینیک‌ها، بر اساس موعد.</p>
      </header>
      <FollowDailyPanel user={user} />
      <div className="flex flex-wrap gap-2">
        {SCOPES.map((item) => (
          <button key={item.id} type="button" onClick={() => setScope(item.id)} className={`px-3 min-h-11 rounded-2xl text-sm btn-press ${scope === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
            {item.label}
          </button>
        ))}
      </div>
      {isError && <p className="text-destructive">بارگذاری پیگیری‌ها ناموفق بود.</p>}
      {isLoading && <p className="text-muted-foreground">در حال بارگذاری…</p>}
      {!isLoading && !data.length && (
        <div className="card-soft p-8 text-center text-muted-foreground">در این بازه پیگیری‌ای نیست.</div>
      )}
      <ul className="space-y-4">
        {(Array.isArray(data) ? data : []).map((f) => (
          <li key={f.id} className="card-soft p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 justify-between">
              <div>
                <Link to={f.customer_id ? `/customers/${f.customer_id}` : "/customers"} className="font-bold text-base hover:text-primary">
                  {f.customer_name || "بدون مشتری"}
                </Link>
                <p className="text-xs text-muted-foreground mt-1 break-words">
                  {f.channel_label} · {FOLLOW_STATUS[f.status] || f.status}
                  {f.customer_city ? ` · ${f.customer_city}${f.customer_neighborhood ? "، " + f.customer_neighborhood : ""}` : ""}
                </p>
                <p className="text-xs text-muted-foreground mt-1 break-words">موعد: {faDate(f.due_at)}</p>
                <p className="text-xs font-medium mt-1 break-words">آخرین پیگیر: {f.last_follower_name || "—"}</p>
                <p className="text-xs text-muted-foreground mt-1 break-words">ثبت توسط {f.created_by_name || f.assigned_to_name || "—"} · {faDate(f.created_date)}</p>
              </div>
              {f.status !== "done" && (user?.role === "super_admin" || user?.id === f.created_by_id) && (
                <button className="min-h-11 px-4 rounded-2xl bg-primary text-primary-foreground btn-press" onClick={() => mutate.mutate({ id: f.id, status: "done" })}>
                  ثبت انجام
                </button>
              )}
            </div>
            <FollowUpManage follow={f} />
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-muted p-3">
                <p className="text-[11px] font-semibold text-muted-foreground mb-1">چه اتفاقی افتاد</p>
                <p className="text-sm leading-6">{f.happened || f.notes || "—"}</p>
              </div>
              <div className="rounded-2xl bg-warning-soft p-3">
                <p className="text-[11px] font-semibold mb-1">کار باقی‌مانده</p>
                <p className="text-sm leading-6">{f.remaining || "—"}</p>
              </div>
            </div>
            <AttachmentPanel parentType="follow_up" parentId={f.id} batch={attachments} />
          </li>
        ))}
      </ul>
    </div>
  );
}
