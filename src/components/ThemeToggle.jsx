import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { applyTheme, getStoredTheme, setTheme } from "@/lib/theme";

export default function ThemeToggle({ className = "" }) {
  const [mode, setMode] = useState(getStoredTheme);
  const [resolved, setResolved] = useState(() => applyTheme(getStoredTheme()));

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onChange = () => setResolved(applyTheme(getStoredTheme()));
    media?.addEventListener("change", onChange);
    return () => media?.removeEventListener("change", onChange);
  }, []);

  const next = resolved === "dark" ? "light" : "dark";
  const toggle = () => {
    setMode(next);
    setResolved(setTheme(next));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl text-foreground neu-raised btn-press ${className}`}
      aria-label={resolved === "dark" ? "تغییر به تم روشن" : "تغییر به تم تیره"}
      title={resolved === "dark" ? "تم روشن" : "تم تیره"}
    >
      {resolved === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      <span className="sr-only">{mode}</span>
    </button>
  );
}
