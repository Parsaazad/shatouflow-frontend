import { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

const HEARTBEAT_INTERVAL = 30000; // 30s
const IDLE_TIMEOUT = 5 * 60 * 1000; // 5 min
const ACTIVITY_EVENTS = ["mousemove", "keydown", "click", "scroll", "touchstart", "wheel"];

export default function usePresence() {
  const { user, isAuthenticated } = useAuth();
  const heartbeatRef = useRef(null);
  const idleTimerRef = useRef(null);
  const lastActivityRef = useRef(Date.now());
  const currentStatusRef = useRef("offline");
  const isVisibleRef = useRef(true);
  const sendingRef = useRef(false);

  const sendHeartbeat = async (status) => {
    if (sendingRef.current) return;
    if (!user) return;
    sendingRef.current = true;
    currentStatusRef.current = status;
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      await base44.functions.invoke("teamPresence", {
        action: "heartbeat",
        employee_id: session.employee_id,
        status: status,
      });
    } catch (e) {
      // silent fail — heartbeat will retry
    }
    sendingRef.current = false;
  };

  const sendEndSession = async () => {
    if (!user) return;
    try {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      await base44.functions.invoke("teamPresence", { action: "endSession", employee_id: session.employee_id });
    } catch {
      // heartbeat will expire naturally (90s stale timeout)
    }
  };

  const resetIdleTimer = () => {
    lastActivityRef.current = Date.now();
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      // User has been idle for 5 min
      if (currentStatusRef.current === "active") {
        sendHeartbeat("idle");
      }
    }, IDLE_TIMEOUT);
  };

  const handleActivity = () => {
    const wasIdle = currentStatusRef.current === "idle";
    resetIdleTimer();
    // If coming back from idle, send active heartbeat immediately
    if (wasIdle && isVisibleRef.current) {
      sendHeartbeat("active");
    }
  };

  const handleVisibilityChange = () => {
    const visible = !document.hidden;
    isVisibleRef.current = visible;
    if (visible) {
      // Tab became visible — resume active if not idle
      const timeSinceActivity = Date.now() - lastActivityRef.current;
      if (timeSinceActivity < IDLE_TIMEOUT) {
        sendHeartbeat("active");
      } else {
        sendHeartbeat("idle");
      }
    } else {
      // Tab hidden — close active interval
      sendHeartbeat("hidden");
    }
  };

  const handleBeforeUnload = () => {
    sendEndSession();
  };

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    // Initial heartbeat
    sendHeartbeat("active");
    resetIdleTimer();

    // Set up heartbeat interval
    heartbeatRef.current = setInterval(() => {
      const timeSinceActivity = Date.now() - lastActivityRef.current;
      const visible = !document.hidden;

      if (!visible) {
        // Tab hidden — don't send active heartbeat
        return;
      }

      if (timeSinceActivity >= IDLE_TIMEOUT) {
        if (currentStatusRef.current !== "idle") {
          sendHeartbeat("idle");
        }
      } else {
        // Active
        sendHeartbeat("active");
      }
    }, HEARTBEAT_INTERVAL);

    // Activity listeners
    ACTIVITY_EVENTS.forEach(evt => {
      window.addEventListener(evt, handleActivity, { passive: true });
    });

    // Visibility
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Before unload
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      ACTIVITY_EVENTS.forEach(evt => {
        window.removeEventListener(evt, handleActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      sendEndSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]);
}