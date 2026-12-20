import { Check } from "lucide-react";
import { BRAND_TONE } from "./format";

function toggle(list, id) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export default function BrandInterestPicker({ catalog, value, onChange }) {
  const brands = value?.brands || [];
  const products = value?.products || [];
  const brandOther = value?.brand_other || {};
  const interests = value?.general_interests || [];
  const catalogBrands = catalog?.brands || [];
  const general = catalog?.general_interests || [];

  const set = (patch) => onChange({ ...value, ...patch });

  const toggleBrand = (id) => {
    const next = toggle(brands, id);
    const allowed = new Set();
    catalogBrands.filter((b) => next.includes(b.id)).forEach((b) => {
      b.groups.forEach((g) => g.items.forEach((item) => allowed.add(item.id)));
    });
    const nextProducts = products.filter((p) => allowed.has(p));
    const nextOther = { ...brandOther };
    Object.keys(nextOther).forEach((key) => {
      if (!next.includes(key)) delete nextOther[key];
    });
    set({ brands: next, products: nextProducts, brand_other: nextOther });
  };

  return (
    <div className="space-y-5">
      <section>
        <h3 className="text-sm font-semibold mb-2">برندها</h3>
        <p className="text-xs text-muted-foreground mb-3">اول برند را انتخاب کنید تا محصولات همان برند باز شود.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {catalogBrands.map((brand) => {
            const active = brands.includes(brand.id);
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => toggleBrand(brand.id)}
                className={`rounded-2xl px-3 py-3 text-right min-h-11 btn-press ${
                  active ? `${BRAND_TONE[brand.id] || "bg-primary text-primary-foreground"} shadow-soft` : "bg-muted text-foreground"
                }`}
                aria-pressed={active}
              >
                <p className="text-xs font-bold tracking-wide">{brand.name}</p>
                <p className="text-[11px] opacity-80 mt-0.5">{brand.name_fa}</p>
              </button>
            );
          })}
        </div>
      </section>

      {catalogBrands.filter((b) => brands.includes(b.id)).map((brand) => (
        <section key={brand.id} className="card-soft p-4 space-y-4">
          <header className="flex items-center justify-between gap-2">
            <h4 className="font-semibold">{brand.name} <span className="text-muted-foreground font-normal text-sm">{brand.name_fa}</span></h4>
          </header>
          {brand.groups.map((group) => (
            <div key={group.id} className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">{group.title}</p>
              <ul className="grid sm:grid-cols-2 gap-1.5">
                {group.items.map((item) => {
                  const checked = products.includes(item.id);
                  return (
                    <li key={item.id}>
                      <label className={`flex items-start gap-2 rounded-2xl px-3 py-2.5 min-h-11 cursor-pointer ${checked ? "bg-primary/10 text-foreground" : "bg-muted hover:bg-muted/80"}`}>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => set({ products: toggle(products, item.id) })}
                        />
                        <span className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40"}`}>
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span className={`text-sm leading-6 ${item.featured ? "font-semibold" : ""}`}>{item.label}</span>
                      </label>
                      {item.other && checked && (
                        <input
                          className="mt-2 w-full input-base bg-card px-3 shadow-soft dark:border dark:border-white/10"
                          value={brandOther[brand.id] || ""}
                          onChange={(e) => set({ brand_other: { ...brandOther, [brand.id]: e.target.value } })}
                          placeholder="توضیح سایر…"
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      ))}

      <section>
        <h3 className="text-sm font-semibold mb-2">علاقه‌مندی کلی مشتری</h3>
        <ul className="grid sm:grid-cols-2 gap-1.5">
          {general.map((item) => {
            const checked = interests.includes(item.id);
            return (
              <li key={item.id}>
                <label className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 min-h-11 cursor-pointer ${checked ? "bg-primary/10" : "bg-muted hover:bg-muted/80"}`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => set({ general_interests: toggle(interests, item.id) })}
                  />
                  <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40"}`}>
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="text-sm">{item.label}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
