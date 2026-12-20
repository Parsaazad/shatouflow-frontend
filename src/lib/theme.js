const KEY = "shatouflow-theme";

export function getStoredTheme() {
  try {
    return localStorage.getItem(KEY) || "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(mode = getStoredTheme()) {
  if (mode === "light" || mode === "dark") return mode;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(mode = getStoredTheme()) {
  const resolved = resolveTheme(mode);
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.classList.toggle("light", resolved === "light");
  document.documentElement.style.colorScheme = resolved;
  const themeColor = resolved === "dark" ? "#12181B" : "#F3EEE8";
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute("content", themeColor);
  });
  document.documentElement.classList.add("theme-switching");
  window.setTimeout(() => document.documentElement.classList.remove("theme-switching"), 320);
  return resolved;
}

export function setTheme(mode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* ignore */
  }
  return applyTheme(mode);
}
