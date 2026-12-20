import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const DURATION_MS = 333;

export default function LogoSplash() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(false);
      return undefined;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="logo-splash" role="status" aria-live="polite" aria-label="در حال بارگذاری">
      <div className="logo-splash-stage">
        <span className="logo-splash-halo" aria-hidden="true" />
        <span className="logo-splash-orbit" aria-hidden="true" />
        <img
          src="/brand/shatouflow-logo.png"
          alt=""
          className="logo-splash-mark"
          width={96}
          height={96}
        />
      </div>
    </div>
  );
}
