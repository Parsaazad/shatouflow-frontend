import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Minus, Plus, Search, Trash2, PackagePlus, X } from "lucide-react";
import { BRAND_TONE, KIND_LABEL, ORDER_STATUS } from "./format";
import { VoiceLabeledField } from "@/components/FieldVoiceButton";
import ConfirmDialog from "@/components/ConfirmDialog";
import { getWorkspaceProfile } from "@/lib/workspaceProfile";
import { useAuth } from "@/lib/AuthContext";

function money(n) {
  return Number(n || 0).toLocaleString("fa-IR");
}

function parseIntFa(value, fallback = 0) {
  const mapped = String(value ?? "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const n = Number(mapped.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : fallback;
}

function newKey() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `ln-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function catalogProductId(item) {
  return item.product_id || (item.groupTitle ? item.id : "") || "";
}

function QtyPrice({ line, onPatch }) {
  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="space-y-1">
        <span className="text-[11px] text-muted-foreground">تعداد</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="w-11 h-11 rounded-xl neu-raised inline-flex items-center justify-center btn-press shrink-0"
            onClick={() => onPatch({ quantity: Math.max(1, (line.quantity || 1) - 1) })}
            aria-label="کاهش تعداد"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            dir="ltr"
            inputMode="numeric"
            className="input-base w-full text-center bg-card px-1 h-11"
            value={line.quantity}
            onChange={(e) => onPatch({ quantity: Math.max(1, parseIntFa(e.target.value, 1)) })}
            aria-label="تعداد"
          />
          <button
            type="button"
            className="w-11 h-11 rounded-xl neu-raised inline-flex items-center justify-center btn-press shrink-0"
            onClick={() => onPatch({ quantity: (line.quantity || 1) + 1 })}
            aria-label="افزایش تعداد"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <label className="space-y-1 min-w-0">
        <span className="text-[11px] text-muted-foreground">قیمت واحد (تومان)</span>
        <input
          dir="ltr"
          inputMode="numeric"
          className="input-base w-full bg-card px-3 h-11"
          value={line.unit_price === 0 ? "" : line.unit_price}
          onChange={(e) => onPatch({ unit_price: Math.max(0, parseIntFa(e.target.value, 0)) })}
          placeholder="۰ = درخواست"
          aria-label="قیمت واحد به تومان"
        />
      </label>
    </div>
  );
}

export default function OrderComposer({ catalog, customers, catalogLoading, customersLoading, submitting, error, onSubmit }) {
  const { user } = useAuth();
  const notesHint = getWorkspaceProfile(user).stt.orderNotes;
  const brands = catalog?.brands || [];
  const [customerId, setCustomerId] = useState("");
  const [customerQ, setCustomerQ] = useState("");
  const [pickingCustomer, setPickingCustomer] = useState(true);
  const [brandId, setBrandId] = useState(brands[0]?.id || "shatou");
  const [productQ, setProductQ] = useState("");
  const [lines, setLines] = useState([]);
  const [pendingLine, setPendingLine] = useState(null);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("confirmed");
  const [createTask, setCreateTask] = useState(true);
  const [customTitle, setCustomTitle] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [localError, setLocalError] = useState("");
  const errorRef = useRef(null);

  useEffect(() => {
    if (!brandId && brands[0]?.id) setBrandId(brands[0].id);
  }, [brands, brandId]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const filteredCustomers = useMemo(() => {
    const q = customerQ.trim().toLowerCase();
    const list = Array.isArray(customers) ? customers : [];
    if (!q) return list.slice(0, 40);
    return list.filter((c) =>
      [c.name, c.phone, c.city, c.neighborhood].filter(Boolean).join(" ").toLowerCase().includes(q)
    ).slice(0, 40);
  }, [customers, customerQ]);

  const selectedCustomer = (customers || []).find((c) => c.id === customerId);
  const activeBrand = brands.find((b) => b.id === brandId) || brands[0];

  const catalogItems = useMemo(() => {
    if (!activeBrand) return [];
    const q = productQ.trim().toLowerCase();
    const rows = [];
    activeBrand.groups.forEach((group) => {
      group.items.forEach((item) => {
        if (q && !`${item.label} ${group.title}`.toLowerCase().includes(q)) return;
        rows.push({
          ...item,
          groupTitle: group.title,
          brand_id: activeBrand.id,
          brand_name: activeBrand.name,
          brand_name_fa: activeBrand.name_fa,
        });
      });
    });
    return rows;
  }, [activeBrand, productQ]);

  const total = lines.reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unit_price) || 0), 0);
  const brandCounts = useMemo(() => {
    const counts = {};
    lines.forEach((line) => {
      if (line.brand_id) counts[line.brand_id] = (counts[line.brand_id] || 0) + 1;
    });
    return counts;
  }, [lines]);

  const selectedByProduct = (id) => lines.find((l) => l.product_id === id);

  const makeLine = (item, patch = {}) => ({
    _key: newKey(),
    product_id: catalogProductId(item),
    brand_id: item.brand_id || brandId || "",
    brand_name: item.brand_name_fa || item.brand_name || "",
    title: (item.title || item.label || "").trim(),
    other: Boolean(item.other),
    quantity: 1,
    unit_price: 0,
    ...patch,
  });

  const addLine = (item, patch = {}) => {
    const productId = catalogProductId(item);
    setLines((prev) => {
      if (productId) {
        const idx = prev.findIndex((l) => l.product_id === productId);
        if (idx >= 0) return prev;
      }
      return [...prev, makeLine(item, patch)];
    });
    setLocalError("");
  };

  const patchLine = (key, patch) => {
    setLines((prev) => prev.map((l) => (l._key === key ? { ...l, ...patch } : l)));
  };

  const removeLine = (key) => setLines((prev) => prev.filter((l) => l._key !== key));

  const chooseCustomer = (id) => {
    setCustomerId(id);
    setPickingCustomer(false);
    setLocalError("");
  };

  const submit = (e) => {
    e.preventDefault();
    if (!customerId) {
      setLocalError("پزشک یا کلینیک را انتخاب کنید.");
      errorRef.current?.focus();
      return;
    }
    if (!lines.length) {
      setLocalError("حداقل یک محصول از کاتالوگ انتخاب کنید.");
      errorRef.current?.focus();
      return;
    }
    if (lines.some((l) => !(l.title || "").trim())) {
      setLocalError("برای قلم «سایر» توضیح بنویسید.");
      errorRef.current?.focus();
      return;
    }
    setLocalError("");
    onSubmit({
      customer_id: customerId,
      status,
      notes,
      create_task: createTask,
      lines: lines.map((l) => ({
        product_id: l.product_id,
        brand_id: l.brand_id,
        title: l.title.trim(),
        quantity: Number(l.quantity) || 1,
        unit_price: Number(l.unit_price) || 0,
      })),
    });
  };

  const displayError = localError || error;

  return (
    <form onSubmit={submit} className="card-soft p-4 sm:p-5 space-y-5" dir="rtl">
      <header className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
          <PackagePlus className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="font-bold text-base sm:text-lg">افزودن سفارش دقیق</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-6">
            پرونده را انتخاب کنید، محصول کاتالوگ را با تعداد و قیمت بگذارید، بعد ثبت کنید. قیمت صفر یعنی درخواست بدون مبلغ.
          </p>
        </div>
      </header>

      {displayError ? (
        <div
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="rounded-2xl bg-destructive/10 text-destructive p-3 text-sm outline-none"
        >
          {displayError}
        </div>
      ) : null}

      <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(16rem,0.85fr)] gap-5">
        <div className="space-y-4 min-w-0">
          <section className="space-y-2" id="order-customer">
            <p className="text-sm font-medium">
              پزشک / کلینیک <span className="text-destructive">*</span>
            </p>
            {selectedCustomer && !pickingCustomer ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-primary/10 px-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{selectedCustomer.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {KIND_LABEL[selectedCustomer.kind] || selectedCustomer.kind} · {selectedCustomer.phone || "بدون شماره"} · {[selectedCustomer.city, selectedCustomer.neighborhood].filter(Boolean).join("، ") || "—"}
                  </p>
                </div>
                <button type="button" className="text-sm text-primary font-medium min-h-11 px-2 shrink-0 btn-press" onClick={() => setPickingCustomer(true)}>
                  تغییر
                </button>
              </div>
            ) : (
              <>
                <label className="relative block">
                  <span className="sr-only">جستجوی پزشک یا کلینیک</span>
                  <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    value={customerQ}
                    onChange={(e) => setCustomerQ(e.target.value)}
                    placeholder="جستجو نام، تلفن یا شهر"
                    className="input-base w-full bg-background pr-9 px-3"
                    autoComplete="off"
                  />
                </label>
                {customersLoading ? (
                  <p className="text-sm text-muted-foreground">در حال بارگذاری پرونده‌ها…</p>
                ) : !customers?.length ? (
                  <p className="text-sm text-muted-foreground">
                    هنوز پرونده‌ای نیست. اول از{" "}
                    <Link to="/customers" className="text-primary font-medium">پزشکان و کلینیک‌ها</Link>
                    {" "}پرونده بسازید.
                  </p>
                ) : (
                  <ul className="max-h-48 overflow-y-auto rounded-2xl bg-muted/50 p-1.5 space-y-1">
                    {filteredCustomers.map((c) => {
                      const active = c.id === customerId;
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => chooseCustomer(c.id)}
                            className={`w-full text-right rounded-xl px-3 py-2.5 min-h-11 btn-press ${active ? "bg-primary text-primary-foreground" : "hover:bg-background"}`}
                            aria-pressed={active}
                          >
                            <p className="text-sm font-medium truncate">{c.name}</p>
                            <p className={`text-[11px] truncate ${active ? "opacity-80" : "text-muted-foreground"}`}>
                              {KIND_LABEL[c.kind] || c.kind} · {c.phone || "بدون شماره"} · {[c.city, c.neighborhood].filter(Boolean).join("، ") || "—"}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                    {!filteredCustomers.length && <li className="p-3 text-xs text-muted-foreground">نتیجه‌ای پیدا نشد.</li>}
                  </ul>
                )}
              </>
            )}
          </section>

          <section className="space-y-3" id="order-products">
            <p className="text-sm font-medium">
              محصولات کاتالوگ <span className="text-destructive">*</span>
            </p>
            {catalogLoading && !brands.length ? (
              <p className="text-sm text-muted-foreground">در حال بارگذاری کاتالوگ…</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {brands.map((brand) => (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => { setBrandId(brand.id); setProductQ(""); }}
                      className={`px-3 min-h-11 rounded-2xl text-sm btn-press border ${brandId === brand.id ? `${BRAND_TONE[brand.id]} border-transparent shadow-soft` : "bg-muted border-transparent"}`}
                      aria-pressed={brandId === brand.id}
                    >
                      {brand.name_fa}
                      {brandCounts[brand.id] ? (
                        <span className="mr-1.5 text-[11px] tabular-nums">({money(brandCounts[brand.id])})</span>
                      ) : null}
                    </button>
                  ))}
                </div>
                <label className="relative block">
                  <span className="sr-only">جستجو در محصولات برند</span>
                  <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    value={productQ}
                    onChange={(e) => setProductQ(e.target.value)}
                    placeholder={`جستجو در محصولات ${activeBrand?.name_fa || ""}`}
                    className="input-base w-full bg-background pr-9 px-3"
                    autoComplete="off"
                  />
                </label>
                <div className="max-h-[32rem] overflow-y-auto space-y-4 pr-0.5">
                  {(activeBrand?.groups || []).map((group) => {
                    const items = catalogItems.filter((i) => i.groupTitle === group.title);
                    if (!items.length) return null;
                    return (
                      <div key={group.id} className="space-y-2">
                        <h3 className="text-xs font-semibold text-muted-foreground">{group.title}</h3>
                        <ul className="grid sm:grid-cols-2 gap-1.5">
                          {items.map((item) => {
                            const hit = selectedByProduct(item.id);
                            return (
                              <li key={item.id} className={`rounded-2xl ${hit ? "bg-primary/10 ring-1 ring-primary/30" : "bg-muted"}`}>
                                <button
                                  type="button"
                                  onClick={() => (hit ? removeLine(hit._key) : addLine(item))}
                                  className="w-full text-right px-3 py-2.5 min-h-11 btn-press flex items-start gap-2"
                                  aria-pressed={Boolean(hit)}
                                >
                                  <span className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${hit ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/30"}`}>
                                    {hit ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                  </span>
                                  <span className="min-w-0">
                                    <span className={`block text-sm leading-6 ${item.featured ? "font-semibold" : ""}`}>{item.label}</span>
                                    {hit ? <span className="text-[11px] text-primary">انتخاب شد · {money(hit.quantity)} عدد</span> : null}
                                  </span>
                                </button>
                                {hit ? (
                                  <div className="px-3 pb-3 space-y-2">
                                    {item.other ? (
                                      <label className="block space-y-1">
                                        <span className="text-[11px] text-muted-foreground">توضیح سایر</span>
                                        <input
                                          value={hit.title === item.label ? "" : hit.title}
                                          onChange={(e) => patchLine(hit._key, { title: e.target.value })}
                                          placeholder="مثلاً قطعه یا خدمت خارج از لیست"
                                          className="input-base w-full bg-card px-3 text-sm"
                                        />
                                      </label>
                                    ) : null}
                                    <QtyPrice line={hit} onPatch={(patch) => patchLine(hit._key, patch)} />
                                  </div>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                  {productQ && !catalogItems.length ? (
                    <p className="text-xs text-muted-foreground p-2">محصولی با این جستجو پیدا نشد.</p>
                  ) : null}
                </div>
              </>
            )}
          </section>

          <div className="space-y-1.5">
            <p className="text-sm font-medium">قلم خارج از کاتالوگ</p>
            <div className="grid sm:grid-cols-[1fr_8rem_auto] gap-2">
              <label className="min-w-0">
                <span className="sr-only">عنوان قلم سفارشی</span>
                <input
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="اگر در کاتالوگ نیست بنویسید"
                  className="input-base w-full bg-background px-3"
                />
              </label>
              <label>
                <span className="sr-only">قیمت قلم سفارشی</span>
                <input
                  dir="ltr"
                  inputMode="numeric"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="قیمت"
                  className="input-base w-full bg-background px-3"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  const title = customTitle.trim();
                  if (!title) return;
                  addLine(
                    { title, product_id: "", brand_id: brandId || "", brand_name_fa: activeBrand?.name_fa },
                    { quantity: 1, unit_price: parseIntFa(customPrice, 0) }
                  );
                  setCustomTitle("");
                  setCustomPrice("");
                }}
                className="min-h-11 px-4 rounded-2xl neu-raised text-sm font-medium btn-press"
              >
                افزودن
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-4 min-w-0 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl bg-muted/40 p-3 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">اقلام انتخاب‌شده</h3>
              {lines.length ? (
                <button type="button" onClick={() => setLines([])} className="text-xs text-muted-foreground min-h-9 px-2 btn-press inline-flex items-center gap-1">
                  <X className="w-3.5 h-3.5" /> پاک کردن
                </button>
              ) : null}
            </div>
            {!lines.length && <p className="text-xs text-muted-foreground">هنوز محصولی انتخاب نشده.</p>}
            <ul className="space-y-3">
              {lines.map((line) => (
                <li key={line._key} className="rounded-2xl bg-background p-3 space-y-2 shadow-soft">
                  {line.other || !line.product_id ? (
                    <label className="block space-y-1">
                      <span className="sr-only">عنوان قلم</span>
                      <input
                        value={line.title}
                        onChange={(e) => patchLine(line._key, { title: e.target.value })}
                        className="input-base w-full bg-card px-3 text-sm"
                      />
                    </label>
                  ) : (
                    <p className="text-sm font-medium leading-6">{line.title}</p>
                  )}
                  {line.brand_name ? <p className="text-[11px] text-muted-foreground">{line.brand_name}</p> : null}
                  <QtyPrice line={line} onPatch={(patch) => patchLine(line._key, patch)} />
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-muted-foreground">جمع این قلم: {money((line.quantity || 0) * (line.unit_price || 0))} تومان</span>
                    <button type="button" onClick={() => setPendingLine(line)} className="text-destructive inline-flex items-center gap-1 min-h-11 px-2 btn-press" aria-label={`حذف ${line.title}`}>
                      <Trash2 className="w-3.5 h-3.5" /> حذف
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium">وضعیت سفارش</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full input-base bg-background px-3 min-h-11">
              {Object.entries(ORDER_STATUS).filter(([id]) => ["draft", "confirmed"].includes(id)).map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </label>
          <VoiceLabeledField label="یادداشت" value={notes} onChange={setNotes}>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full rounded-2xl bg-background px-3 py-3 text-sm shadow-inset" placeholder={notesHint} />
          </VoiceLabeledField>
          <label className="flex items-center gap-2 min-h-11 text-sm">
            <input type="checkbox" checked={createTask} onChange={(e) => setCreateTask(e.target.checked)} className="w-4 h-4" />
            ساخت وظیفه پیگیری برای این سفارش
          </label>
        </aside>
      </div>

      <div className="sticky z-20 max-md:-mx-4 max-md:bottom-[calc(60px+env(safe-area-inset-bottom))] md:bottom-2 md:mt-2">
        <div className="flex items-center justify-between gap-3 max-md:border-t max-md:bg-background/95 max-md:px-4 max-md:py-2 md:rounded-2xl md:bg-card md:border md:border-border md:px-3 md:py-2">
          <div aria-live="polite" className="min-w-0">
            <p className="text-[11px] text-muted-foreground">مبلغ کل · {money(lines.length)} قلم</p>
            <p className="text-sm font-semibold tabular-nums truncate">{money(total)} تومان</p>
          </div>
          <button
            type="submit"
            disabled={submitting || !customerId || !lines.length}
            className="min-h-10 px-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold btn-press disabled:opacity-50 shrink-0"
          >
            {submitting ? "در حال ثبت…" : "ثبت سفارش"}
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={!!pendingLine}
        title="حذف قلم"
        message={`«${pendingLine?.title || "این قلم"}» از سفارش حذف شود؟`}
        onConfirm={() => { removeLine(pendingLine._key); setPendingLine(null); }}
        onCancel={() => setPendingLine(null)}
      />
    </form>
  );
}
