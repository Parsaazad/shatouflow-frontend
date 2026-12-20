// Browser compatibility detection, sanitized error logging, and global error handlers.
// Used by the Report Assistant to make Edge/cross-browser failures traceable and recoverable.

export function getBrowserInfo() {
  if (typeof navigator === "undefined") {
    return { browser_name: "unknown", browser_version: "", os_name: "unknown", device_type: "unknown", engine_name: "unknown", viewport_width: 0, viewport_height: 0 };
  }
  const ua = navigator.userAgent;
  let browser_name = "unknown";
  let browser_version = "";
  let engine_name = "unknown";

  // Edge (Chromium) — must check before Chrome since Edge UA contains "Edg"
  if (/Edg\/(\d+)/.test(ua)) {
    browser_name = "Microsoft Edge";
    engine_name = "Chromium";
    browser_version = (ua.match(/Edg\/(\d+)/) || [])[1] || "";
  } else if (/Chrome\/(\d+)/.test(ua) && !/Edg/.test(ua)) {
    browser_name = "Google Chrome";
    engine_name = "Blink";
    browser_version = (ua.match(/Chrome\/(\d+)/) || [])[1] || "";
  } else if (/Firefox\/(\d+)/.test(ua)) {
    browser_name = "Mozilla Firefox";
    engine_name = "Gecko";
    browser_version = (ua.match(/Firefox\/(\d+)/) || [])[1] || "";
  } else if (/Safari\/(\d+)/.test(ua) && !/Chrome/.test(ua)) {
    browser_name = "Safari";
    engine_name = "WebKit";
    browser_version = (ua.match(/Version\/(\d+)/) || [])[1] || "";
  }

  let os_name = "unknown";
  if (/Windows NT/.test(ua)) os_name = "Windows";
  else if (/Mac OS X/.test(ua)) os_name = "macOS";
  else if (/Android/.test(ua)) os_name = "Android";
  else if (/iPhone|iPad|iPod/.test(ua)) os_name = "iOS";
  else if (/Linux/.test(ua)) os_name = "Linux";

  let device_type = "desktop";
  if (/Mobi|Android/i.test(ua)) device_type = "mobile";
  else if (/iPad|Tablet/.test(ua)) device_type = "tablet";

  const viewport_width = typeof window !== "undefined" ? window.innerWidth : 0;
  const viewport_height = typeof window !== "undefined" ? window.innerHeight : 0;

  return { browser_name, browser_version, os_name, device_type, engine_name, viewport_width, viewport_height };
}

// Sanitize error before persisting — strip tokens/secrets, truncate, no report content.
function sanitizeError(err) {
  const message = (err && (err.message || String(err))) || "Unknown error";
  return message
    .replace(/[?&](token|key|password|secret|authorization)=[^&\s]+/gi, "$1=REDACTED")
    .slice(0, 500);
}

// Log a compatibility/runtime error to AuditLog (sanitized). Never throws.
export async function logCompatibilityError({ error, route, component_name, feature_name, api_endpoint, api_status_code }) {
  try {
    const { base44 } = await import("@/api/base44Client");
    const info = getBrowserInfo();
    await base44.entities.AuditLog.create({
      actor_id: "frontend",
      actor_name: info.browser_name ? `${info.browser_name} ${info.browser_version}` : "frontend",
      actor_role: "system",
      action: "frontend_compatibility_error",
      entity_type: "frontend_error",
      details: JSON.stringify({
        route: route || (typeof window !== "undefined" ? window.location.pathname : ""),
        component_name: component_name || "",
        feature_name: feature_name || "",
        ...info,
        error_name: (error && error.name) || "Error",
        error_message: sanitizeError(error),
        stack_trace: (error && error.stack) ? error.stack.slice(0, 1000) : "",
        network_status: typeof navigator !== "undefined" ? (navigator.onLine ? "online" : "offline") : "unknown",
        api_endpoint: api_endpoint || "",
        api_status_code: api_status_code || null,
        timestamp: new Date().toISOString(),
      }),
      severity: "warning",
    });
  } catch (_e) {
    // Logging must never break the UI.
  }
}

// Install window-level error + unhandled-rejection listeners. Returns a cleanup function.
export function installGlobalErrorHandlers(route) {
  if (typeof window === "undefined") return () => {};

  const onError = (event) => {
    logCompatibilityError({
      error: event.error || { message: event.message, name: "Error" },
      route,
      feature_name: "runtime_error",
    });
  };
  const onRejection = (event) => {
    logCompatibilityError({
      error: event.reason instanceof Error ? event.reason : { message: String(event.reason), name: "UnhandledRejection" },
      route,
      feature_name: "unhandled_promise",
    });
  };

  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}