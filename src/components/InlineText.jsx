import React from "react";

// Plane-style inline code: `text` renders as <code>, raw text stays stored as-is.
const RE = /`([^`\n]+)`/g;

export default function InlineText({ text, invert = false }) {
  const s = text == null ? "" : String(text);
  if (!s.includes("`")) return s;
  const out = [];
  let last = 0;
  let m;
  RE.lastIndex = 0;
  while ((m = RE.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(<code key={m.index} className={invert ? "inline-code inline-code-invert" : "inline-code"} dir="ltr">{m[1]}</code>);
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return <>{out}</>;
}
