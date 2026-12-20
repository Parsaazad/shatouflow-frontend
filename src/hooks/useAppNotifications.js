import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import {
  announceNotification,
  loadSeen,
  onNotifyToast,
  saveSeen,
  unlockNotifyAudio,
} from "@/lib/notify";

export default function useAppNotifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const seenRef = useRef(null);
  const primed = useRef(false);
  const [toasts, setToasts] = useState([]);

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () => base44.entities.Notification.filter({ user_id: user.id }, "-created_date", 20),
    enabled: !!user?.id,
    refetchInterval: 8000,
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    const wake = () => unlockNotifyAudio();
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  useEffect(() => {
    return onNotifyToast((toast) => {
      setToasts((list) => [toast, ...list.filter((row) => row.id !== toast.id)].slice(0, 3));
      window.setTimeout(() => {
        setToasts((list) => list.filter((row) => row.id !== toast.id));
      }, toast.urgent ? 9000 : 5600);
    });
  }, []);

  useEffect(() => {
    if (!user?.id) {
      seenRef.current = null;
      primed.current = false;
      return;
    }
    seenRef.current = loadSeen(user.id);
    primed.current = false;
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !Array.isArray(notifications)) return;
    if (!primed.current) {
      const seen = seenRef.current || new Set();
      if (seen.size === 0) {
        notifications.forEach((row) => {
          if (row.id) seen.add(row.id);
        });
        saveSeen(user.id, seen);
      }
      seenRef.current = seen;
      primed.current = true;
      return;
    }
    const seen = seenRef.current;
    const fresh = notifications.filter((row) => row.id && !seen.has(row.id) && !row.read);
    fresh.forEach((row) => {
      seen.add(row.id);
      const title = String(row.title || "");
      const message = String(row.message || "");
      if (title.includes("واکنش") || message.includes("واکنش")) return;
      announceNotification(row);
    });
    notifications.forEach((row) => {
      if (row.id) seen.add(row.id);
    });
    saveSeen(user.id, seen);
  }, [notifications, user?.id]);

  const dismissToast = (id) => setToasts((list) => list.filter((row) => row.id !== id));
  const openToast = (toast) => {
    dismissToast(toast.id);
    if (toast.link) navigate(toast.link);
  };

  return { toasts, dismissToast, openToast };
}
