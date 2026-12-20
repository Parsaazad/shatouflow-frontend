import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { crmApi } from "@/api/base44Client";
import { Plus, Search, X, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/AuthContext";
import CustomerForm from "@/components/crm/CustomerForm";
import { BRAND_TONE, KIND_LABEL, emptyCustomer } from "@/components/crm/format";

const FOLLOW_FILTER = [
  { id: "all", label: "همه" },
  { id: "overdue", label: "دیرکرد" },
  { id: "scheduled", label: "موعد دارد" },
  { id: "none", label: "بدون پیگیری" },
];

const SORTS = [
  { id: "name", label: "نام" },
  { id: "city", label: "شهر" },
  { id: "neighborhood", label: "محله" },
  { id: "kind", label: "نوع" },
  { id: "created", label: "تاریخ ثبت" },
];
const PAGE_SIZES = [12, 24, 48];
const TITLE_PREFIX = /^(سرکار خانم دکتر|خانم دکتر|آقای دکتر|دکتر|کلینیک|درمانگاه|بیمارستان|مرکز)\s+/;

function faCount(value) {
  return Number(value || 0).toLocaleString("fa-IR");
}

function nameKey(value) {
  return String(value || "")
    .replace(/\u200c/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .replace(TITLE_PREFIX, "");
}

function cmpText(a, b, dir) {
  const left = String(a || "").trim();
  const right = String(b || "").trim();
  if (!left && !right) return 0;
  if (!left) return 1;
  if (!right) return -1;
  const order = left.localeCompare(right, "fa", { sensitivity: "base", numeric: true });
  return dir === "desc" ? -order : order;
}

function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("gap-start");
  for (let n = start; n <= end; n += 1) pages.push(n);
  if (end < total - 1) pages.push("gap-end");
  pages.push(total);
  return pages;
}

export default function Customers() {
  const { user } = useAuth();
  const canExport = user?.role === "admin" || user?.role === "super_admin";
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [brand, setBrand] = useState("");
  const [follow, setFollow] = useState("all");
  const [sort, setSort] = useState("name");
  const [dir, setDir] = useState("asc");
  const [pageSize, setPageSize] = useState(24);
  const [page, setPage] = useState(1);
  const listRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [form, setForm] = useState(emptyCustomer());

  const { data: catalog } = useQuery({
    queryKey: ["crm-catalog"],
    queryFn: crmApi.catalog,
    staleTime: 60 * 60 * 1000,
  });
  const { data = [], isError, error, isLoading } = useQuery({
    queryKey: ["customers", q, kind, brand],
    queryFn: () => crmApi.customers(q, { kind, brand }),
    placeholderData: (previous) => previous,
  });
  const create = useMutation({
    mutationFn: (body) => crmApi.createCustomer(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      setOpen(false);
      setForm(emptyCustomer());
    },
  });

  const sorted = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const filtered = follow === "all" ? list : list.filter((c) => c.follow_state === follow);
    const copy = [...filtered];
    copy.sort((a, b) => {
      let order = 0;
      if (sort === "city") order = cmpText(a.city, b.city, dir);
      else if (sort === "neighborhood") order = cmpText(a.neighborhood, b.neighborhood, dir);
      else if (sort === "kind") order = cmpText(KIND_LABEL[a.kind] || a.kind_label || "", KIND_LABEL[b.kind] || b.kind_label || "", dir);
      else if (sort === "created") {
        const left = Date.parse(a.created_date || "") || 0;
        const right = Date.parse(b.created_date || "") || 0;
        if (!left && !right) order = 0;
        else if (!left) order = 1;
        else if (!right) order = -1;
        else order = dir === "desc" ? right - left : left - right;
      } else order = cmpText(nameKey(a.name), nameKey(b.name), dir);
      if (order) return order;
      return cmpText(nameKey(a.name), nameKey(b.name), "asc") || cmpText(a.city, b.city, "asc");
    });
    return copy;
  }, [data, follow, sort, dir]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = sorted.length ? (currentPage - 1) * pageSize : 0;
  const rows = sorted.slice(start, start + pageSize);
  const dirText = sort === "created"
    ? (dir === "desc" ? "جدیدترین اول" : "قدیمی‌ترین اول")
    : (dir === "asc" ? "از الف تا ی" : "از ی تا الف");

  const resetPage = () => setPage(1);
  const goTo = (next) => {
    const target = Math.min(pageCount, Math.max(1, next));
    setPage(target);
    listRef.current?.scrollIntoView({ block: "start" });
  };

  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    setOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const closeSheet = () => {
    setLeaving(true);
    window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, 260);
  };

  useEffect(() => {
    if (!open) return undefined;
    document.body.dataset.sheetOpen = "1";
    window.addEventListener("optiflow:dismiss-sheet", closeSheet);
    return () => {
      delete document.body.dataset.sheetOpen;
      window.removeEventListener("optiflow:dismiss-sheet", closeSheet);
    };
  }, [open]);

  const submit = (e) => {
    e.preventDefault();
    create.mutate(form);
  };

  const exportExcel = async () => {
    const res = await fetch("/api/v1/customers/export.xlsx", { credentials: "include" });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "پزشکان-و-کلینیک‌ها.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="py-4 sm:py-6 space-y-5" dir="rtl">
      <header className="flex flex-col sm:flex-row sm:items-end gap-4 justify-between">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-semibold tracking-wide text-primary">CRM شاتوفلو</p>
          <h1>پزشکان و کلینیک‌ها</h1>
          <p className="text-sm text-muted-foreground leading-6">فهرست صفحه‌بندی‌شده، با جستجو، فیلتر و مرتب‌سازی.</p>
        </div>
        <div className="flex flex-col items-stretch sm:items-end gap-2">
          <button type="button" onClick={() => setOpen(true)} className="min-h-11 px-4 rounded-2xl bg-primary text-primary-foreground inline-flex items-center justify-center gap-2 font-semibold btn-press [&_svg]:pointer-events-none">
            <Plus className="w-4 h-4" /> پرونده جدید
          </button>
          {canExport && (
            <button type="button" onClick={exportExcel} className="min-h-11 px-3 rounded-2xl bg-muted text-foreground inline-flex items-center justify-center gap-1.5 text-sm font-medium btn-press [&_svg]:pointer-events-none">
              <FileSpreadsheet className="w-4 h-4" /> خروجی اکسل
            </button>
          )}
        </div>
      </header>

      <div className="card-soft p-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => { setQ(e.target.value); resetPage(); }} placeholder="جستجو نام، شماره، شهر یا محله" className="input-base w-full border border-input bg-background pr-9 px-3" aria-label="جستجوی مشتری" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ id: "", label: "همه" }, { id: "clinic", label: "کلینیک" }, { id: "doctor", label: "پزشک" }].map((item) => (
            <button key={item.id || "all"} type="button" onClick={() => { setKind(item.id); resetPage(); }} className={`px-3 min-h-11 rounded-2xl text-sm btn-press ${kind === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>{item.label}</button>
          ))}
          {(catalog?.brands || []).map((item) => (
            <button key={item.id} type="button" onClick={() => { setBrand(brand === item.id ? "" : item.id); resetPage(); }} className={`px-3 min-h-11 rounded-2xl text-sm btn-press ${brand === item.id ? BRAND_TONE[item.id] : "bg-muted text-foreground"}`}>{item.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {FOLLOW_FILTER.map((item) => (
            <button key={item.id} type="button" onClick={() => { setFollow(item.id); resetPage(); }} className={`px-3 min-h-11 rounded-2xl text-sm btn-press ${follow === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>{item.label}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,16rem)_auto_auto] sm:items-end">
          <div className="space-y-1 min-w-0">
            <label htmlFor="customer-sort" className="text-xs text-muted-foreground">مرتب‌سازی</label>
            <select
              id="customer-sort"
              value={sort}
              onChange={(e) => {
                const next = e.target.value;
                setSort(next);
                setDir(next === "created" ? "desc" : "asc");
                resetPage();
              }}
              className="input-base w-full min-h-11 bg-background px-3 text-sm text-foreground"
            >
              {SORTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">ترتیب</span>
            <button
              type="button"
              aria-label={`ترتیب فعلی: ${dirText}`}
              aria-pressed={dir === "desc"}
              onClick={() => { setDir((value) => (value === "asc" ? "desc" : "asc")); resetPage(); }}
              className="min-h-11 w-full sm:w-auto px-3 rounded-2xl bg-muted text-foreground text-sm font-medium btn-press"
            >
              {dirText}
            </button>
          </div>
          <div className="space-y-1">
            <label htmlFor="customer-page-size" className="text-xs text-muted-foreground">در هر صفحه</label>
            <select
              id="customer-page-size"
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); resetPage(); }}
              className="input-base w-full sm:w-24 min-h-11 bg-background px-3 text-sm text-foreground"
            >
              {PAGE_SIZES.map((size) => <option key={size} value={size}>{faCount(size)}</option>)}
            </select>
          </div>
        </div>
      </div>

      {isError && <p className="text-destructive text-sm" role="alert">{error?.message || "بارگذاری مشتریان ناموفق بود."}</p>}
      {create.isError && <p className="text-destructive text-sm" role="alert">{create.error?.message || "ذخیره پرونده ناموفق بود."}</p>}
      {isLoading && <p className="text-muted-foreground text-sm">در حال بارگذاری…</p>}
      {!isLoading && !sorted.length && (
        <div className="card-soft p-10 text-center space-y-2">
          <p className="font-semibold">{Array.isArray(data) && data.length ? "با این فیلتر پرونده‌ای پیدا نشد" : "هنوز پرونده‌ای ثبت نشده"}</p>
          <p className="text-sm text-muted-foreground">{Array.isArray(data) && data.length ? "عبارت جستجو یا فیلتر را تغییر دهید." : "اولین پزشک یا کلینیک را با علاقه‌مندی محصول و پیگیری بعدی بسازید."}</p>
        </div>
      )}

      {sorted.length > 0 && (
      <section ref={listRef} aria-label="فهرست پزشکان و کلینیک‌ها" className="scroll-mt-24 space-y-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          نمایش {faCount(start + 1)} تا {faCount(start + rows.length)} از {faCount(sorted.length)}
        </p>
        <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3 min-w-0">
          {rows.map((c) => {
            const place = [c.city, c.neighborhood].filter(Boolean).join("، ");
            const meta = [c.phone, place, c.created_by_name || c.owner_name].filter(Boolean).join(" · ");
            return (
            <li key={c.id} className="min-w-0">
              <Link to={`/customers/${c.id}`} className="block card-soft px-3 py-2 min-h-11 card-hover overflow-hidden">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-semibold text-sm leading-5 truncate min-w-0 flex-1">{c.name}</h2>
                  <span className="text-[10px] text-muted-foreground shrink-0">{KIND_LABEL[c.kind] || c.kind_label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${c.follow_state === "overdue" ? "bg-error-soft text-error" : c.follow_state === "scheduled" ? "bg-warning-soft text-warning-foreground" : "bg-muted text-muted-foreground"}`}>
                    {c.follow_state === "overdue" ? "دیرکرد" : c.follow_state === "scheduled" ? "موعد دارد" : "بدون موعد"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{meta || "بدون شماره"}</p>
              </Link>
            </li>
            );
          })}
        </ul>
        {pageCount > 1 && (
          <nav aria-label="صفحه‌بندی پزشکان" className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={() => goTo(currentPage - 1)} disabled={currentPage <= 1} className="min-h-11 px-3 rounded-2xl bg-muted text-sm font-medium inline-flex items-center gap-1 btn-press disabled:opacity-40">
              <ChevronRight className="w-4 h-4" /> قبلی
            </button>
            <p className="text-sm text-muted-foreground min-w-24 text-center sm:hidden">صفحه {faCount(currentPage)} از {faCount(pageCount)}</p>
            <ol className="hidden sm:flex items-center gap-1">
              {pageList(currentPage, pageCount).map((item) => (
                typeof item === "number" ? (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => goTo(item)}
                      aria-current={item === currentPage ? "page" : undefined}
                      className={`min-h-11 min-w-11 rounded-2xl text-sm font-medium btn-press ${item === currentPage ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                    >
                      {faCount(item)}
                    </button>
                  </li>
                ) : <li key={item} className="px-1 text-muted-foreground" aria-hidden="true">…</li>
              ))}
            </ol>
            <button type="button" onClick={() => goTo(currentPage + 1)} disabled={currentPage >= pageCount} className="min-h-11 px-3 rounded-2xl bg-muted text-sm font-medium inline-flex items-center gap-1 btn-press disabled:opacity-40">
              بعدی <ChevronLeft className="w-4 h-4" />
            </button>
          </nav>
        )}
      </section>
      )}

      {open && (
        <div className={`fixed inset-0 z-[70] bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-6 nav-drawer-overlay ${leaving ? "sheet-leave" : ""}`} onClick={closeSheet}>
          <div className="bg-card text-card-foreground w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-lift nav-drawer-panel dark:border dark:border-white/10" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">پرونده جدید پزشک / کلینیک</h2>
              <button type="button" className="min-h-11 min-w-11" onClick={closeSheet} aria-label="بستن"><X className="w-5 h-5" /></button>
            </div>
            <CustomerForm catalog={catalog} value={form} onChange={setForm} onSubmit={submit} submitting={create.isPending} submitLabel="ثبت پرونده" />
          </div>
        </div>
      )}
    </div>
  );
}
