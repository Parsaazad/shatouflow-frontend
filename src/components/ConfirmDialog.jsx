export default function ConfirmDialog({ open, title = "حذف شود؟", message, confirmLabel = "حذف", onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] bg-black/50 flex items-end sm:items-center justify-center p-4" onClick={onCancel} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="bg-background text-foreground rounded-2xl p-5 max-w-sm w-full shadow-lift border border-border"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-title" className="font-bold text-base mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground leading-6 mb-5">{message}</p>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 min-h-11 rounded-xl bg-muted text-foreground font-medium btn-press">انصراف</button>
          <button type="button" onClick={onConfirm} className="flex-1 min-h-11 rounded-xl bg-destructive text-destructive-foreground font-semibold btn-press">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
