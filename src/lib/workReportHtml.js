const ENCODED_MARKUP = /&lt;\/?[a-z][\s\S]*?&gt;|&amp;(?:nbsp|lt|gt|amp|quot|#\d+);/i;
const BLOCK_TAGS = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "tr", "blockquote", "pre", "section", "article"]);
const SKIP_TAGS = new Set(["script", "style", "iframe", "object", "embed", "head", "title"]);

function decodeEntities(value) {
  if (typeof document !== "undefined") {
    const box = document.createElement("textarea");
    box.innerHTML = value;
    return box.value;
  }
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/&amp;/g, "&");
}

function unwrapEncoded(value) {
  let out = value;
  for (let i = 0; i < 3 && ENCODED_MARKUP.test(out); i += 1) out = decodeEntities(out);
  if (!/<\/?[a-z][\s\S]*>/i.test(out) && /&(?:nbsp|amp|lt|gt|quot|#\d+);/i.test(out)) out = decodeEntities(out);
  return out;
}

function asText(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed === "[object Object]" || trimmed === "<p>[object Object]</p>") return "";
  return unwrapEncoded(value);
}

export function toPlainReport(value) {
  let raw = asText(value);
  if (!raw) return "";
  if (/<\/?\s*[a-z][a-z0-9]*\b[^>]*>/i.test(raw)) {
    const parts = [];
    const lists = [];
    let skip = 0;
    const newline = () => {
      if (parts.length && !parts[parts.length - 1].endsWith("\n")) parts.push("\n");
    };
    const tokens = raw.match(/<!--[\s\S]*?-->|<\/?\s*[a-z][a-z0-9]*\b[^>]*>|[^<]+|</gi) || [];
    tokens.forEach((token) => {
      if (token.startsWith("<!--")) return;
      const tag = /^<(\/?)\s*([a-z][a-z0-9]*)/i.exec(token);
      if (!tag) {
        if (!skip) parts.push(decodeEntities(token));
        return;
      }
      const closing = tag[1] === "/";
      const name = tag[2].toLowerCase();
      if (SKIP_TAGS.has(name)) {
        skip = closing ? Math.max(0, skip - 1) : skip + 1;
        return;
      }
      if (name === "br") { parts.push("\n"); return; }
      if (closing) {
        if ((name === "ul" || name === "ol") && lists.length) lists.pop();
        if (BLOCK_TAGS.has(name)) newline();
        return;
      }
      if (name === "ul" || name === "ol") { newline(); lists.push({ type: name, n: 0 }); return; }
      if (name === "li") {
        newline();
        const list = lists[lists.length - 1];
        if (list && list.type === "ol") { list.n += 1; parts.push(`${list.n.toLocaleString("fa-IR")}. `); }
        else parts.push("• ");
        return;
      }
      if (BLOCK_TAGS.has(name)) newline();
    });
    raw = parts.join("");
  }
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/\u200b/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t\f\v]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function toPlain(value) {
  return toPlainReport(value);
}
