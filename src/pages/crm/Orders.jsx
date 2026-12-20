import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { crmApi } from "@/api/base44Client";
import { Link } from "react-router-dom";
import OrderComposer from "@/components/crm/OrderComposer";
import { KIND_LABEL, ORDER_STATUS } from "@/components/crm/format";

function money(n) {
  return Number(n || 0).toLocaleString("fa-IR");
}

export default function Orders() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ["orders"],
    queryFn: () => crmApi.orders(),
  });
  const { data: catalog, isLoading: catalogLoading } = useQuery({
    queryKey: ["crm-catalog"],
    queryFn: crmApi.catalog,
    staleTime: 60 * 60 * 1000,
  });
  const { data: customers = [], isLoading: customersLoading } = useQuery({
    queryKey: ["customers", "", "", ""],
    queryFn: () => crmApi.customers(""),
  });
  const [formKey, setFormKey] = useState(0);
  const create = useMutation({
    mutationFn: (body) => crmApi.createOrder(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
      setError("");
      setFormKey((n) => n + 1);
    },
    onError: (e) => setError(e.message || "ثبت سفارش ناموفق بود."),
  });

  const rows = Array.isArray(data) ? data : [];
  const visible = useMemo(
    () => (filter === "all" ? rows : rows.filter((o) => o.status === filter)),
    [rows, filter]
  );

  const submit = async (payload) => {
    setError("");
    if (!payload.customer_id) {
      setError("پزشک یا کلینیک را انتخاب کنید.");
      return;
    }
    if (!payload.lines?.length) {
      setError("حداقل یک محصول انتخاب کنید.");
      return;
    }
    try {
      await create.mutateAsync(payload);
    } catch {
      /* onError already set the message */
    }
  };

  return (
    <div className="py-6 space-y-6" dir="rtl">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">درخواست‌ها و سفارش‌ها</h1>
        <p className="text-sm text-muted-foreground">ثبت دقیق سفارش از کاتالوگ محصولات و پیگیری فروش متصل به پرونده.</p>
      </header>

      <OrderComposer
        key={formKey}
        catalog={catalog}
        customers={Array.isArray(customers) ? customers : []}
        catalogLoading={catalogLoading}
        customersLoading={customersLoading}
        submitting={create.isPending}
        error={error}
        onSubmit={submit}
      />

      {create.isSuccess && create.data?.number ? (
        <p role="status" className="card-soft p-3 text-sm text-primary">
          سفارش {create.data.number} ثبت شد.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {[{ id: "all", label: "همه" }, ...Object.entries(ORDER_STATUS).map(([id, label]) => ({ id, label }))].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`px-3 min-h-11 rounded-2xl text-sm btn-press ${filter === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isError && <p className="text-destructive">بارگذاری سفارش‌ها ناموفق بود.</p>}
      {isLoading && <p className="text-muted-foreground">در حال بارگذاری…</p>}
      {!isLoading && !visible.length && (
        <div className="card-soft p-8 text-center text-muted-foreground">سفارشی در این وضعیت نیست.</div>
      )}

      <div className="hidden md:block overflow-x-auto rounded-2xl bg-card shadow-soft dark:border dark:border-white/10">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-right">
            <tr>
              <th className="p-3">شماره</th>
              <th className="p-3">پزشک / کلینیک</th>
              <th className="p-3">اقلام</th>
              <th className="p-3">وضعیت</th>
              <th className="p-3">مبلغ</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((o) => (
              <tr key={o.id} className="border-t align-top">
                <td className="p-3 tabular-nums whitespace-nowrap">{o.number}</td>
                <td className="p-3">
                  {o.customer_id ? (
                    <Link className="text-primary" to={`/customers/${o.customer_id}`}>{o.customer_name || "مشتری"}</Link>
                  ) : "—"}
                  {o.customer_kind ? <span className="block text-[11px] text-muted-foreground">{KIND_LABEL[o.customer_kind] || ""}</span> : null}
                </td>
                <td className="p-3">
                  <p className="font-medium">{o.title}</p>
                  <ul className="mt-1 text-xs text-muted-foreground space-y-0.5">
                    {(o.lines || []).slice(0, 4).map((line) => (
                      <li key={line.id}>{line.title} × {money(line.quantity)}{line.unit_price ? ` · ${money(line.unit_price)}` : ""}</li>
                    ))}
                    {(o.lines || []).length > 4 ? <li>و {(o.lines.length - 4).toLocaleString("fa-IR")} قلم دیگر</li> : null}
                  </ul>
                </td>
                <td className="p-3 whitespace-nowrap">{ORDER_STATUS[o.status] || o.status}</td>
                <td className="p-3 tabular-nums whitespace-nowrap">{money(o.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="md:hidden space-y-3">
        {visible.map((o) => (
          <li key={o.id} className="card-soft p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium leading-6">{o.title || o.number}</p>
                {o.customer_id ? (
                  <Link to={`/customers/${o.customer_id}`} className="text-xs text-primary">{o.customer_name}</Link>
                ) : null}
              </div>
              <span className="text-[11px] shrink-0 bg-muted px-2 py-1 rounded-full">{ORDER_STATUS[o.status] || o.status}</span>
            </div>
            <ul className="text-xs text-muted-foreground space-y-0.5">
              {(o.lines || []).map((line) => (
                <li key={line.id}>{line.title} × {money(line.quantity)}{line.unit_price ? ` · ${money(line.unit_price)} تومان` : ""}</li>
              ))}
            </ul>
            <p className="text-sm font-semibold tabular-nums">{money(o.amount)} تومان</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
