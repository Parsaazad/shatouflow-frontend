import React, { useState, useEffect, useRef } from "react";
import { X, Printer, Download, Loader2 } from "lucide-react";
import { triggerDownload } from "@/lib/reportExport";

function withBase(html) {
  if (!html || /<base\s/i.test(html)) return html || "";
  const base = `<base href="${window.location.origin}/">`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (tag) => `${tag}${base}`);
  return base + html;
}

/**
 * Full-screen in-app report viewer.
 * The report is written into a blank frame so it never becomes a page in
 * browser history. Leaving the viewer and pressing Back stays in the app.
 */
export default function ReportViewer({ fileUrl, html, title, downloadName, onClose }) {
  const frameRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [markup, setMarkup] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const lengthAtOpen = window.history.length;
    try { window.history.pushState(window.history.state, "", window.location.href); } catch (e) {}
    return () => {
      const extra = window.history.length - lengthAtOpen;
      if (extra > 0) window.history.go(-extra);
    };
  }, []);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    setError("");
    if (html) {
      setMarkup(html);
      setLoading(false);
      return undefined;
    }
    if (!fileUrl) {
      setMarkup("");
      setError("خطا در نمایش گزارش");
      setLoading(false);
      return undefined;
    }
    (async () => {
      try {
        const res = await fetch(fileUrl, { credentials: "include" });
        if (!res.ok) throw new Error("report");
        const text = await res.text();
        if (cancel) return;
        setMarkup(text);
        setLoading(false);
      } catch (e) {
        if (cancel) return;
        setMarkup("");
        setError("خطا در نمایش گزارش");
        setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, [fileUrl, html]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !markup) return;
    const doc = frame.contentDocument || frame.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(withBase(markup));
    doc.close();
  }, [markup]);

  const handlePrint = () => {
    try {
      const frame = frameRef.current;
      if (frame && frame.contentWindow) {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      }
    } catch (e) {}
  };

  const handleDownload = () => {
    if (!markup) return;
    const blob = new Blob([markup], { type: "text/html; charset=utf-8" });
    triggerDownload(blob, downloadName || "report.html");
  };

  return (
    <div className="fixed inset-0 z-[100] bg-card text-card-foreground flex flex-col" style={{ direction: "rtl" }}>
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 bg-brand-blue text-white shrink-0" style={{ paddingTop: "calc(0.75rem + env(safe-area-inset-top))" }}>
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 text-sm font-medium btn-press shrink-0"
        >
          <X className="w-5 h-5" /> <span className="hidden sm:inline">بستن</span>
        </button>
        <p className="text-xs sm:text-sm font-medium truncate flex-1 text-center">{title || "مشاهده گزارش"}</p>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 text-xs font-medium bg-white/15 hover:bg-white/25 px-2.5 py-2 rounded-lg btn-press"
          >
            <Printer className="w-4 h-4" /> <span className="hidden sm:inline">چاپ</span>
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 text-xs font-medium bg-white/15 hover:bg-white/25 px-2.5 py-2 rounded-lg btn-press"
          >
            <Download className="w-4 h-4" /> <span className="hidden sm:inline">دانلود</span>
          </button>
        </div>
      </div>

      <div className="flex-1 relative bg-gray-50 min-h-0">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
          </div>
        )}
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <p className="text-sm text-destructive text-center">{error}</p>
          </div>
        ) : (
          <iframe
            ref={frameRef}
            id="report-viewer-iframe"
            title="گزارش"
            className="w-full h-full border-0"
            style={{ minHeight: 0 }}
          />
        )}
      </div>
    </div>
  );
}
