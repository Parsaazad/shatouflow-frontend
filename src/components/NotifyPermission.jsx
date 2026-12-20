import { BellRing, Smartphone } from "lucide-react";

export default function NotifyPermission({ denied, iosHint, onEnable, onLater }) {
  return (
    <div className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-6" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="notify-permission-title">
      <button type="button" className="absolute inset-0 bg-black/45 nav-drawer-overlay" aria-label="بعداً" onClick={onLater} />
      <div className="relative w-full max-w-md bg-card text-card-foreground rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-lift nav-drawer-panel dark:border dark:border-white/10 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary inline-flex items-center justify-center mb-4">
          <BellRing className="w-6 h-6" />
        </div>
        <h2 id="notify-permission-title" className="text-lg font-bold leading-7">اعلان‌های شاتوفلو را روشن کنید</h2>
        <p className="text-sm text-muted-foreground mt-2 leading-6">
          برای وظیفهٔ جدید، یادآوری، مهلت، پیگیری و بقیهٔ خبرها یک صدای مشخص می‌آید و روی گوشی یا ویندوز به‌صورت نوتیفیکیشن دیده می‌شود.
        </p>
        {denied && (
          <p className="text-sm text-destructive mt-3 leading-6">
            مرورگر قبلاً اعلان را بسته است. از تنظیمات سایت، اجازهٔ اعلان را برای شاتوفلو روشن کنید و همین صفحه را دوباره باز کنید.
          </p>
        )}
        {iosHint && (
          <p className="text-xs text-muted-foreground mt-3 leading-5 inline-flex items-start gap-2">
            <Smartphone className="w-4 h-4 mt-0.5 shrink-0" />
            در آیفون، برای اعلان وقتی برنامه بسته است، شاتوفلو را از سافاری به صفحهٔ اصلی اضافه کنید.
          </p>
        )}
        <div className="flex flex-col-reverse sm:flex-row gap-2 mt-5">
          <button type="button" onClick={onLater} className="min-h-11 flex-1 rounded-2xl bg-muted text-foreground font-medium btn-press">
            بعداً
          </button>
          <button type="button" onClick={denied ? onLater : onEnable} className="min-h-11 flex-1 rounded-2xl bg-primary text-primary-foreground font-semibold btn-press">
            {denied ? "متوجه شدم" : "فعال کردن اعلان"}
          </button>
        </div>
      </div>
    </div>
  );
}
