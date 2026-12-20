import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { crmApi } from "@/api/base44Client";
import BrandInterestPicker from "./BrandInterestPicker";
import { emptyCustomer, KIND_LABEL, STATUS_LABEL } from "./format";
import { VoiceLabeledField } from "@/components/FieldVoiceButton";
import { getWorkspaceProfile } from "@/lib/workspaceProfile";
import { useAuth } from "@/lib/AuthContext";
import { onlyPhoneDigits } from "@/lib/authValidation";
import { isIranCity, onlyCityLetters, suggestIranCities } from "@/lib/iranCities";

function digits(value) {
  return String(value || "")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\D/g, "");
}

function normText(value) {
  return String(value || "")
    .replace(/\u200c/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function fieldMatches(rows, field, query, selfId) {
  const raw = String(query || "").trim();
  if (!raw) return [];
  const needle = field === "phone" ? digits(raw) : normText(raw);
  if (!needle) return [];
  return rows.filter((row) => {
    if (selfId && row.id === selfId) return false;
    const hay = field === "phone" ? digits(row.phone) : normText(row[field]);
    return hay && hay.includes(needle);
  });
}

function SimilarList({ items, onPick }) {
  if (!items.length) return null;
  return (
    <ul className="mt-1 max-h-[8.25rem] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card shadow-soft" role="listbox">
      {items.map((row) => (
        <li key={row.id}>
          <button
            type="button"
            onClick={() => onPick(row)}
            className="w-full text-right px-3 min-h-11 text-sm hover:bg-muted btn-press"
          >
            <span className="font-medium">{row.name}</span>
            <span className="text-muted-foreground"> · {row.phone || "بدون شماره"} · {[row.city, row.neighborhood].filter(Boolean).join("، ") || "بدون محل"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function CustomerForm({ catalog, value, onChange, onSubmit, submitting, submitLabel = "ذخیره پرونده", existingId = "" }) {
  const { user } = useAuth();
  const notesHint = getWorkspaceProfile(user).stt.customerNotes;
  const form = { ...emptyCustomer(), ...value };
  const set = (patch) => onChange({ ...form, ...patch });
  const [tried, setTried] = useState(false);
  const [closedSuggest, setClosedSuggest] = useState({});
  const typeField = (field, patch) => {
    setClosedSuggest((prev) => ({ ...prev, [field]: false }));
    set(patch);
  };
  const pickField = (field, patch) => {
    setClosedSuggest((prev) => ({ ...prev, [field]: true }));
    set(patch);
  };
  const { data: existing = [] } = useQuery({
    queryKey: ["customers", "suggest"],
    queryFn: () => crmApi.customers(""),
  });
  const rows = Array.isArray(existing) ? existing : [];
  const nameHits = useMemo(() => fieldMatches(rows, "name", form.name, existingId), [rows, form.name, existingId]);
  const phoneHits = useMemo(() => fieldMatches(rows, "phone", form.phone, existingId), [rows, form.phone, existingId]);
  const citySuggestions = useMemo(() => suggestIranCities(form.city), [form.city]);
  const areaHits = useMemo(() => fieldMatches(rows, "neighborhood", form.neighborhood, existingId), [rows, form.neighborhood, existingId]);
  const duplicate = rows.some((row) => {
    if (existingId && row.id === existingId) return false;
    const sameName = normText(form.name) && normText(row.name) === normText(form.name);
    const samePhone = digits(form.phone).length >= 8 && digits(row.phone) === digits(form.phone);
    return sameName || samePhone;
  });
  const errors = {
    name: normText(form.name).length < 2 ? "نام پزشک یا کلینیک الزامی است" : "",
    phone: digits(form.phone).length < 8 ? "شماره تماس باید حداقل ۸ رقم باشد" : "",
    city: !normText(form.city) ? "شهر الزامی است" : !isIranCity(form.city) ? "شهر را از فهرست شهرهای ایران انتخاب کنید" : "",
  };
  const blocked = Boolean(errors.name || errors.phone || errors.city || duplicate);

  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    if (blocked) return;
    onSubmit?.(e);
  };

  return (
    <form onSubmit={submit} className="space-y-6" dir="rtl">
      <div className="grid grid-cols-2 gap-4">
        {Object.entries(KIND_LABEL).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => set({ kind: id })}
            className={`rounded-2xl min-h-11 px-3 py-3 font-medium btn-press ${form.kind === id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium">نام پزشک یا کلینیک</span>
          <input required value={form.name} onChange={(e) => typeField("name", { name: e.target.value })} className="w-full input-base bg-card px-3 shadow-soft dark:border dark:border-white/10" placeholder="مثلاً کلینیک دندانپزشکی نور" aria-invalid={tried && !!errors.name} />
          <SimilarList items={closedSuggest.name ? [] : nameHits} onPick={(row) => pickField("name", { name: row.name })} />
          {tried && errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">شماره تماس</span>
          <input required type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={form.phone} onChange={(e) => typeField("phone", { phone: onlyPhoneDigits(e.target.value) })} className="w-full input-base bg-card px-3 shadow-soft dark:border dark:border-white/10" placeholder="۰۲۱ یا ۰۹۱۲" aria-invalid={tried && !!errors.phone} />
          <SimilarList items={closedSuggest.phone ? [] : phoneHits} onPick={(row) => pickField("phone", { phone: row.phone })} />
          {tried && errors.phone ? <p className="text-xs text-destructive">{errors.phone}</p> : null}
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">وضعیت پرونده</span>
          <select value={form.status} onChange={(e) => set({ status: e.target.value })} className="w-full input-base bg-card px-3 shadow-soft dark:border dark:border-white/10">
            {Object.entries(STATUS_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">شهر</span>
          <input required value={form.city} onChange={(e) => typeField("city", { city: onlyCityLetters(e.target.value) })} className="w-full input-base bg-card px-3 shadow-soft dark:border dark:border-white/10" placeholder="تهران" aria-invalid={tried && !!errors.city} autoComplete="off" />
          {!closedSuggest.city && citySuggestions.length ? (
            <ul className="mt-1 max-h-[8.25rem] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card shadow-soft" role="listbox">
              {citySuggestions.map((city) => (
                <li key={city}>
                  <button type="button" onClick={() => pickField("city", { city })} className="w-full text-right px-3 min-h-11 text-sm hover:bg-muted btn-press">
                    {city}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {tried && errors.city ? <p className="text-xs text-destructive">{errors.city}</p> : null}
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">محله</span>
          <input value={form.neighborhood} onChange={(e) => typeField("neighborhood", { neighborhood: e.target.value })} className="w-full input-base bg-card px-3 shadow-soft dark:border dark:border-white/10" placeholder="ونک، زعفرانیه، …" />
          <SimilarList items={closedSuggest.neighborhood ? [] : areaHits} onPick={(row) => pickField("neighborhood", { neighborhood: row.neighborhood })} />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium">تخصص / زمینه کار</span>
          <input value={form.specialty} onChange={(e) => set({ specialty: e.target.value })} className="w-full input-base bg-card px-3 shadow-soft dark:border dark:border-white/10" placeholder="ایمپلنت، دیجیتال، جراحی، …" />
        </label>
        <div className="sm:col-span-2">
          <VoiceLabeledField label="یادداشت پرونده" value={form.notes} onChange={(v) => set({ notes: v })}>
            <textarea value={form.notes} onChange={(e) => set({ notes: e.target.value })} rows={3} className="w-full rounded-2xl bg-card px-3 py-3 text-sm shadow-soft dark:border dark:border-white/10" placeholder={notesHint} />
          </VoiceLabeledField>
        </div>
      </div>
      <BrandInterestPicker catalog={catalog} value={form} onChange={set} />
      {duplicate ? <p className="text-sm text-destructive" role="alert">پزشک یا کلینیک با همین نام یا شماره تماس قبلاً ثبت شده است.</p> : null}
      <button type="submit" disabled={submitting} className="w-full min-h-11 rounded-2xl bg-primary text-primary-foreground font-semibold btn-press disabled:opacity-50">
        {submitting ? "در حال ذخیره…" : submitLabel}
      </button>
    </form>
  );
}
