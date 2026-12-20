import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { crmApi } from "@/api/base44Client";
import { useState } from "react";
import { Phone, MapPin, Pencil, ClipboardList, Sparkles } from "lucide-react";
import CustomerForm from "@/components/crm/CustomerForm";
import FollowUpComposer, { FollowUpManage } from "@/components/crm/FollowUpComposer";
import AttachmentPanel, { useAttachments } from "@/components/attachments/Attachments";
import { BRAND_TONE, FOLLOW_STATUS, KIND_LABEL, STATUS_LABEL, faDate } from "@/components/crm/format";
import { useAuth } from "@/lib/AuthContext";

export default function CustomerDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const isManager = ["manager", "admin", "super_admin", "viewer"].includes(user?.role);

  const { data: catalog } = useQuery({ queryKey: ["crm-catalog"], queryFn: crmApi.catalog, staleTime: 60 * 60 * 1000 });
  const { data, isError, isLoading } = useQuery({
    queryKey: ["customer", id],
    queryFn: () => crmApi.customer(id),
  });
  const { data: report } = useQuery({
    queryKey: ["customer-report", id],
    queryFn: () => crmApi.customerReport(id),
    enabled: Boolean(id) && isManager,
  });

  const save = useMutation({
    mutationFn: (body) => crmApi.updateCustomer(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer", id] });
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["customer-report", id] });
      setEditing(false);
    },
  });
  const follow = useMutation({
    mutationFn: (body) => crmApi.createFollowUp({ ...body, customer_id: id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer", id] });
      qc.invalidateQueries({ queryKey: ["follow-ups"] });
      qc.invalidateQueries({ queryKey: ["customer-report", id] });
    },
  });
  const closeFollow = useMutation({
    mutationFn: ({ fid, body }) => crmApi.updateFollowUp(fid, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer", id] });
      qc.invalidateQueries({ queryKey: ["follow-ups"] });
    },
  });

  const attachments = useAttachments("follow_up", (Array.isArray(data?.follow_ups) ? data.follow_ups : []).map((f) => f.id));
  if (isLoading) return <p className="p-6 text-muted-foreground">در حال بارگذاری پرونده…</p>;
  if (isError || data?.error) return <p className="p-6 text-destructive">پرونده در دسترس نیست.</p>;

  const follows = data.follow_ups || [];
  const openFollows = follows.filter((f) => f.status === "scheduled" || f.status === "overdue");

  return (
    <div className="py-6 space-y-6" dir="rtl">
      <Link to="/customers" className="text-sm text-primary">بازگشت به فهرست</Link>
      <header className="card-soft p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">{KIND_LABEL[data.kind]} · {STATUS_LABEL[data.status]}</p>
            <h1 className="text-2xl font-bold mt-1">{data.name}</h1>
            <p className="text-sm text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1"><Phone className="w-4 h-4" />{data.phone || "—"}</span>
              <span className="inline-flex items-center gap-1"><MapPin className="w-4 h-4" />{[data.city, data.neighborhood].filter(Boolean).join("، ") || "—"}</span>
            </p>
            {data.specialty && <p className="text-sm mt-1 break-words">تخصص: {data.specialty}</p>}
            <p className="text-xs text-muted-foreground mt-2 break-words">ثبت‌کننده: {data.created_by_name || data.owner_name || "—"} · {faDate(data.created_date)}</p>
            {data.owner_name && <p className="text-xs text-muted-foreground mt-1 break-words">مسئول پرونده: {data.owner_name}</p>}
          </div>
          <button type="button" onClick={() => { setForm(data); setEditing((v) => !v); }} className="min-h-11 px-3 rounded-2xl bg-muted inline-flex items-center gap-2 btn-press">
            <Pencil className="w-4 h-4" /> {editing ? "بستن ویرایش" : "ویرایش پرونده"}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(data.brands || []).map((b) => <span key={b} className={`text-[11px] px-2 py-0.5 rounded-full border ${BRAND_TONE[b] || "bg-muted"}`}>{b.toUpperCase()}</span>)}
        </div>
        {!!data.product_labels?.length && (
          <p className="text-sm text-muted-foreground leading-6">{data.product_labels.slice(0, 8).join(" · ")}</p>
        )}
      </header>

      {isManager && report?.summary && (
        <section className="card-soft p-5 space-y-2">
          <h2 className="font-semibold inline-flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" /> گزارش آماده برای مدیر</h2>
          <pre className="whitespace-pre-wrap text-sm font-sans leading-7">{report.summary}</pre>
          <p className="text-xs text-muted-foreground">در دستیار گزارش‌گیر بنویسید: گزارش کلینیک {data.name}</p>
        </section>
      )}

      {editing && form && (
        <section className="card-soft p-5">
          <CustomerForm catalog={catalog} existingId={data.id} value={form} onChange={setForm} onSubmit={(e) => { e.preventDefault(); save.mutate(form); }} submitting={save.isPending} />
        </section>
      )}

      <section className="card-soft p-5 space-y-4">
        <h2 className="font-semibold">ثبت پیگیری جدید</h2>
        <p className="text-sm text-muted-foreground">بنویسید دقیقاً چه شد و چه کاری مانده؛ موعد بعدی روی پرونده می‌نشیند.</p>
        {follow.isError && <p className="text-destructive text-sm">{follow.error?.message}</p>}
        <FollowUpComposer onSubmit={(body) => follow.mutateAsync(body)} submitting={follow.isPending} />
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">زمان‌بندی باز ({openFollows.length.toLocaleString("fa-IR")})</h2>
        {!!follows.length && <p className="text-sm font-medium">آخرین پیگیر: {data.last_follower_name || follows[0]?.created_by_name || "—"}</p>}
        {!openFollows.length && <p className="text-sm text-muted-foreground card-soft p-6">پیگیری بازی نیست.</p>}
        {openFollows.map((f) => (
          <article key={f.id} className="card-soft p-4 space-y-2">
            <div className="space-y-1 text-sm min-w-0">
              <p className="font-medium break-words">{f.channel_label} · {FOLLOW_STATUS[f.status]}</p>
              <p className="text-muted-foreground break-words">موعد: {faDate(f.due_at)}</p>
              <p className="font-medium break-words">آخرین پیگیر: {f.last_follower_name || data.last_follower_name || "—"}</p>
              <p className="text-muted-foreground break-words">ثبت توسط {f.created_by_name || f.assigned_to_name || "—"} · {faDate(f.created_date)}</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-muted/50 p-3">
                <p className="text-[11px] font-semibold text-muted-foreground mb-1">چه اتفاقی افتاد</p>
                <p className="text-sm leading-6">{f.happened || f.notes || "—"}</p>
              </div>
              <div className="rounded-xl bg-warning-soft p-3">
                <p className="text-[11px] font-semibold mb-1">کار باقی‌مانده</p>
                <p className="text-sm leading-6">{f.remaining || "—"}</p>
              </div>
            </div>
            {f.status !== "done" && (user?.role === "super_admin" || user?.id === f.created_by_id) && (
              <button type="button" className="min-h-11 px-4 rounded-2xl bg-primary text-primary-foreground btn-press" onClick={() => closeFollow.mutate({ fid: f.id, body: { status: "done", result: f.happened } })}>
                ثبت انجام
              </button>
            )}
            <AttachmentPanel parentType="follow_up" parentId={f.id} batch={attachments} />
            <FollowUpManage follow={f} />
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">تاریخچه پیگیری</h2>
        {follows.map((f) => (
          <article key={f.id} className="card-soft p-4 text-sm space-y-1">
            <p className="font-medium break-words">{f.title} · {FOLLOW_STATUS[f.status]}</p>
            <p className="font-medium break-words">آخرین پیگیر: {f.last_follower_name || data.last_follower_name || "—"}</p>
            <p className="text-muted-foreground break-words">ثبت توسط {f.created_by_name || f.assigned_to_name || "—"} · {faDate(f.created_date)}</p>
            {f.happened && <p>اتفاق: {f.happened}</p>}
            {f.remaining && <p>باقی‌مانده: {f.remaining}</p>}
            {f.result && <p>نتیجه: {f.result}</p>}
            {!openFollows.some((item) => item.id === f.id) && <AttachmentPanel parentType="follow_up" parentId={f.id} batch={attachments} className="mt-2" />}
            {!openFollows.some((item) => item.id === f.id) && <FollowUpManage follow={f} />}
          </article>
        ))}
      </section>

      <section className="card-soft p-4 space-y-2">
        <h2 className="font-medium inline-flex items-center gap-2"><ClipboardList className="w-4 h-4" /> درخواست‌ها و کارهای مرتبط</h2>
        {(data.orders || []).map((o) => (
          <div key={o.id} className="text-sm flex justify-between gap-3">
            <span>{o.number} · {o.title}</span>
            <span className="tabular-nums text-muted-foreground">{o.status}</span>
          </div>
        ))}
        {(data.works || []).map((w) => (
          <div key={w.id} className="text-sm flex justify-between gap-3">
            <span>{w.title}</span>
            <span className="text-muted-foreground">{w.status}</span>
          </div>
        ))}
        {!data.orders?.length && !data.works?.length && <p className="text-sm text-muted-foreground">کار مرتبطی ثبت نشده.</p>}
      </section>
    </div>
  );
}
