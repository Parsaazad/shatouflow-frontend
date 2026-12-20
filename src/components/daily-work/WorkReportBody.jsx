import React from "react";
import { toPlainReport } from "@/lib/workReportHtml";

export default function WorkReportBody({ html, className = "", clamp }) {
  const text = toPlainReport(html);
  return (
    <p
      dir="rtl"
      className={`text-sm leading-7 whitespace-pre-wrap break-words text-foreground/90 [unicode-bidi:plaintext] ${clamp ? "line-clamp-3" : ""} ${className}`}
    >
      {text || "—"}
    </p>
  );
}

export function workReportPreview(html, max = 140) {
  const plain = toPlainReport(html).replace(/\s+/g, " ").trim();
  if (plain.length <= max) return { text: plain, isLong: false };
  return { text: plain.slice(0, max), isLong: true };
}
