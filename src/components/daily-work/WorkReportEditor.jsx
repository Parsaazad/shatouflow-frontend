import React, { useImperativeHandle, useRef, forwardRef } from "react";

const WorkReportEditor = forwardRef(function WorkReportEditor(
  { value, onChange, placeholder, maxLength = 10000, disabled },
  ref,
) {
  const elRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focus: () => elRef.current?.focus(),
    getText: () => elRef.current?.value || "",
    getHtml: () => elRef.current?.value || "",
    insertText: (text) => {
      const el = elRef.current;
      const added = String(text || "").trim();
      if (!el || !added) return;
      const current = el.value || "";
      const start = el.selectionStart ?? current.length;
      const end = el.selectionEnd ?? current.length;
      const before = current.slice(0, start);
      const after = current.slice(end);
      const glueBefore = before && !before.endsWith("\n") ? "\n" : "";
      const next = `${before}${glueBefore}${added}${after}`.slice(0, maxLength);
      onChange?.(next);
      requestAnimationFrame(() => {
        el.focus();
        const caret = Math.min(next.length, (before + glueBefore + added).length);
        el.setSelectionRange(caret, caret);
      });
    },
  }));

  return (
    <textarea
      ref={elRef}
      value={value || ""}
      onChange={(e) => onChange?.(e.target.value.slice(0, maxLength))}
      placeholder={placeholder}
      maxLength={maxLength}
      disabled={disabled}
      dir="rtl"
      rows={8}
      aria-label="گزارش کارهای امروز"
      aria-required="true"
      className="w-full min-h-[11rem] max-h-[min(48dvh,22rem)] rounded-2xl border border-input bg-card px-3 py-3 text-base leading-7 resize-y outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 [unicode-bidi:plaintext]"
    />
  );
});

export default WorkReportEditor;
