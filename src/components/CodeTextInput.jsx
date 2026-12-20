import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";

/*
 * v6.5.3 — Plane-style inline-code editor (no dependencies).
 * A small contenteditable that stores plain text with backtick markdown
 * (`code`) — exactly the format InlineText renders — but shows the code span
 * live: the moment the closing ` is typed the backticks disappear and the text
 * is shown with the .inline-code style.
 *  - RTL / Persian (dir="auto"), IME-safe (never re-renders while composing)
 *  - paste / drop as plain text, own undo/redo stack (Ctrl/Cmd+Z, Shift+Z, Y, iOS undo)
 *  - Enter: onSubmit for single-line; newline for multiline (or submit with submitOnEnter, Shift+Enter = newline)
 *  - Backspace right after a code span turns it back into raw text (`code) — like undoing the input rule
 */

const CODE_RE = /`([^`\n]+)`/g;
const ZW = "\u200B";

function tokens(value) {
  const out = [];
  let last = 0;
  let m;
  CODE_RE.lastIndex = 0;
  while ((m = CODE_RE.exec(value))) {
    if (m.index > last) out.push({ t: "text", v: value.slice(last, m.index) });
    out.push({ t: "code", v: m[1], start: m.index, end: m.index + m[0].length });
    last = m.index + m[0].length;
  }
  if (last < value.length) out.push({ t: "text", v: value.slice(last) });
  return out;
}

const isCode = (n) => n && n.nodeType === 1 && n.tagName === "CODE";

function serializeNode(node, out, isLastChild) {
  if (node.nodeType === 3) { out.push(node.nodeValue.split(ZW).join("")); return; }
  if (node.nodeType !== 1) return;
  if (node.tagName === "BR") { if (!isLastChild) out.push("\n"); return; }
  if (isCode(node)) {
    const txt = node.textContent.split(ZW).join("");
    if (txt) out.push("`" + txt + "`");
    return;
  }
  const block = /^(DIV|P|LI|H\d)$/.test(node.tagName);
  if (block && out.length && !out[out.length - 1].endsWith("\n")) out.push("\n");
  const kids = Array.from(node.childNodes);
  kids.forEach((k, i) => serializeNode(k, out, i === kids.length - 1));
}

function serialize(root) {
  const out = [];
  const kids = Array.from(root.childNodes);
  kids.forEach((k, i) => serializeNode(k, out, i === kids.length - 1));
  return out.join("");
}

// Is the DOM exactly what render(value) would produce (so we can leave it alone)?
function isCanonical(root) {
  for (const n of root.childNodes) {
    if (n.nodeType === 3) {
      const v = n.nodeValue;
      if (v === ZW) continue;
      if (v.includes(ZW)) return false;
      CODE_RE.lastIndex = 0;
      if (CODE_RE.test(v)) return false;
      continue;
    }
    if (!isCode(n)) return false;
    const t = n.textContent;
    if (!t || t.includes("`") || t.includes("\n") || t.includes(ZW)) return false;
    if (n.childNodes.length !== 1 || n.firstChild.nodeType !== 3) return false;
    if (!(n.nextSibling && n.nextSibling.nodeType === 3 && n.nextSibling.nodeValue === ZW)) return false;
  }
  return true;
}

function render(root, value) {
  while (root.firstChild) root.removeChild(root.firstChild);
  for (const tk of tokens(value)) {
    if (tk.t === "text") { root.appendChild(document.createTextNode(tk.v)); continue; }
    const c = document.createElement("code");
    c.className = "inline-code";
    c.setAttribute("dir", "ltr");
    c.textContent = tk.v;
    root.appendChild(c);
    root.appendChild(document.createTextNode(ZW));
  }
  if (value.endsWith("\n")) root.appendChild(document.createTextNode(ZW));
}

// Logical offset (in the stored string) of a DOM point.
function offsetOf(root, node, offset) {
  const r = document.createRange();
  r.setStart(root, 0);
  try { r.setEnd(node, offset); } catch { return serialize(root).length; }
  const frag = r.cloneContents();
  const box = document.createElement("div");
  box.appendChild(frag);
  let n = serialize(box).length;
  let p = node.nodeType === 1 ? node : node.parentNode;
  while (p && p !== root) {
    if (isCode(p)) {
      // inside a code span: the closing backtick is not before the caret;
      // an empty partial clone was dropped by serialize, so count the opening one.
      const partial = p.textContent.slice(0, node.nodeType === 3 ? offset : 0).split(ZW).join("");
      n += partial ? -1 : 1;
      break;
    }
    p = p.parentNode;
  }
  return n;
}

function getSel(root) {
  const s = window.getSelection();
  if (!s || !s.rangeCount) return null;
  const r = s.getRangeAt(0);
  if (!root.contains(r.startContainer) || !root.contains(r.endContainer)) return null;
  const start = offsetOf(root, r.startContainer, r.startOffset);
  const end = r.collapsed ? start : offsetOf(root, r.endContainer, r.endOffset);
  return { start, end };
}

function setCaret(root, offset) {
  const s = window.getSelection();
  if (!s) return;
  let left = offset;
  let target = null;
  const kids = Array.from(root.childNodes);
  for (let i = 0; i < kids.length && !target; i++) {
    const n = kids[i];
    if (n.nodeType === 3) {
      if (n.nodeValue === ZW) { if (left === 0) target = [n, 1]; continue; }
      const len = n.nodeValue.length;
      if (left <= len) target = [n, left];
      else left -= len;
    } else if (isCode(n)) {
      const txt = n.firstChild;
      const len = (txt ? txt.nodeValue.length : 0) + 2;
      if (left === 0) target = [root, i];
      else if (left < len) target = [txt || n, Math.min(Math.max(left - 1, 0), txt ? txt.nodeValue.length : 0)];
      else left -= len;
    }
  }
  if (!target) target = [root, root.childNodes.length];
  const r = document.createRange();
  r.setStart(target[0], target[1]);
  r.collapse(true);
  s.removeAllRanges();
  s.addRange(r);
}

const CodeTextInput = forwardRef(function CodeTextInput({
  value = "",
  onChange,
  onSubmit,
  onBlur,
  onFocus,
  onKeyDown,
  multiline = false,
  submitOnEnter = false,
  placeholder = "",
  autoFocus = false,
  disabled = false,
  className = "",
  ariaLabel,
  enterKeyHint,
  ...rest
}, ref) {
  const el = useRef(null);
  const emitted = useRef(null);
  const composing = useRef(false);
  const hist = useRef({ list: [{ v: value, c: value.length }], idx: 0, t: 0 });

  const setEmpty = (v) => { if (el.current) el.current.dataset.empty = v ? "false" : "true"; };

  const emit = useCallback((v) => {
    emitted.current = v;
    setEmpty(v);
    onChange?.(v);
  }, [onChange]);

  const record = (v, c, coalesce) => {
    const h = hist.current;
    const now = Date.now();
    if (h.list[h.idx] && h.list[h.idx].v === v) { h.list[h.idx].c = c; return; }
    if (coalesce && h.idx > 0 && h.idx === h.list.length - 1 && now - h.t < 800) {
      h.list[h.idx] = { v, c };
    } else {
      h.list = h.list.slice(0, h.idx + 1);
      h.list.push({ v, c });
      if (h.list.length > 200) h.list.shift();
      h.idx = h.list.length - 1;
    }
    h.t = now;
  };

  const apply = (v, caret, { recordIt = true, coalesce = false } = {}) => {
    const root = el.current;
    if (!root) return;
    render(root, v);
    if (document.activeElement === root) setCaret(root, caret);
    if (recordIt) record(v, caret, coalesce);
    emit(v);
  };

  // external value -> DOM (initial mount, form reset, switching tasks)
  useLayoutEffect(() => {
    const root = el.current;
    if (!root) return;
    if (value === emitted.current) return;
    emitted.current = value;
    render(root, value || "");
    setEmpty(value);
    hist.current = { list: [{ v: value || "", c: (value || "").length }], idx: 0, t: 0 };
  }, [value]);

  useEffect(() => {
    if (autoFocus && el.current) {
      el.current.focus();
      setCaret(el.current, (emitted.current || "").length);
    }
  }, [autoFocus]);

  // native beforeinput (React's onBeforeInput has no inputType)
  const biRef = useRef(null);
  useEffect(() => {
    const root = el.current;
    if (!root) return undefined;
    const h = (e) => biRef.current && biRef.current(e);
    root.addEventListener("beforeinput", h);
    return () => root.removeEventListener("beforeinput", h);
  }, []);

  useImperativeHandle(ref, () => ({
    focus: () => { el.current?.focus(); if (el.current) setCaret(el.current, (emitted.current || "").length); },
    blur: () => el.current?.blur(),
    get element() { return el.current; },
  }));

  const insertText = (text) => {
    const root = el.current;
    const cur = emitted.current || "";
    const sel = getSel(root) || { start: cur.length, end: cur.length };
    const clean = multiline ? text.replace(/\r\n?/g, "\n") : text.replace(/[\r\n]+/g, " ");
    const v = cur.slice(0, sel.start) + clean + cur.slice(sel.end);
    apply(v, sel.start + clean.length);
  };

  const sync = () => {
    const root = el.current;
    if (!root || composing.current) return;
    const v = serialize(root);
    if (!multiline && v.includes("\n")) { const s = getSel(root); apply(v.replace(/\n/g, " "), s ? s.start : v.length); return; }
    if (isCanonical(root)) {
      const s = getSel(root);
      record(v, s ? s.start : v.length, true);
      if (v !== emitted.current) emit(v);
      return;
    }
    const s = getSel(root);
    apply(v, s ? s.start : v.length);
  };

  const undoRedo = (dir) => {
    const h = hist.current;
    const ni = h.idx + dir;
    if (ni < 0 || ni >= h.list.length) return;
    h.idx = ni;
    h.t = 0;
    const { v, c } = h.list[ni];
    apply(v, c, { recordIt: false });
  };

  const enter = (shift) => {
    if (!multiline || (submitOnEnter && !shift)) { onSubmit?.(); return; }
    insertText("\n");
  };

  const handleKeyDown = (e) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const native = e.nativeEvent;
    if (native.isComposing || e.keyCode === 229) return;
    const mod = e.metaKey || e.ctrlKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") { e.preventDefault(); undoRedo(e.shiftKey ? 1 : -1); return; }
    if (mod && k === "y") { e.preventDefault(); undoRedo(1); return; }
    if (mod && (k === "b" || k === "i" || k === "u")) { e.preventDefault(); return; }
    if (e.key === "Enter") { e.preventDefault(); enter(e.shiftKey); return; }
    if (e.key === "Backspace" && !mod && !e.altKey) {
      const root = el.current;
      const s = getSel(root);
      const cur = emitted.current || "";
      if (s && s.start === s.end && s.start > 0) {
        const hit = tokens(cur).find((t) => t.t === "code" && t.end === s.start);
        if (hit) {
          // undo the "input rule": drop the closing backtick, show raw `code
          e.preventDefault();
          apply(cur.slice(0, s.start - 1) + cur.slice(s.start), s.start - 1);
        }
      }
    }
  };

  const handleBeforeInput = (e) => {
    const t = e.inputType;
    if (!t) return;
    if (t === "historyUndo" || t === "historyRedo") { e.preventDefault(); undoRedo(t === "historyUndo" ? -1 : 1); return; }
    if (t.startsWith("format")) { e.preventDefault(); return; }
    if ((t === "insertParagraph" || t === "insertLineBreak") && !composing.current) { e.preventDefault(); enter(false); return; }
    if (t === "insertFromDrop") { e.preventDefault(); }
  };

  biRef.current = handleBeforeInput;

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData("text/plain") || "";
    if (text) insertText(text);
  };

  const handleCopy = (e) => {
    // copy the stored (markdown) form of the selection
    const root = el.current;
    const s = getSel(root);
    if (!s || s.start === s.end) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", (emitted.current || "").slice(s.start, s.end));
    if (e.type === "cut") {
      const cur = emitted.current || "";
      apply(cur.slice(0, s.start) + cur.slice(s.end), s.start);
    }
  };

  return (
    <div
      ref={el}
      role="textbox"
      aria-multiline={multiline ? "true" : "false"}
      aria-label={ariaLabel || placeholder || undefined}
      aria-placeholder={placeholder || undefined}
      aria-disabled={disabled || undefined}
      contentEditable={!disabled}
      suppressContentEditableWarning
      dir="auto"
      tabIndex={disabled ? -1 : 0}
      spellCheck
      enterKeyHint={enterKeyHint || (multiline && !submitOnEnter ? "enter" : onSubmit ? "done" : "enter")}
      data-placeholder={placeholder}
      data-empty={value ? "false" : "true"}
      className={`code-text-input ${multiline ? "is-multiline" : "is-single"} ${className}`}
      onInput={sync}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; setTimeout(sync, 0); }}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onCopy={handleCopy}
      onCut={handleCopy}
      onDrop={(e) => { e.preventDefault(); const t = e.dataTransfer?.getData("text/plain"); if (t) insertText(t); }}
      onBlur={onBlur}
      onFocus={onFocus}
      {...rest}
    />
  );
});

export default CodeTextInput;
