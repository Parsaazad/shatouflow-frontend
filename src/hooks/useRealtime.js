import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { publishAvatar } from "@/lib/liveAvatars";

const TASK_KEYS = ["tasks", "activeTask", "task"];
const PRESENCE_KEYS = ["team-presence"];
const NOTIF_KEYS = ["notifications"];

function keysFor(type) {
  if (!type || type === "ping") return [];
  if (type === "registration.requested" || type === "registration.approved") return ["users", "notifications", "teamMembers"];
  if (type.includes("presence")) return PRESENCE_KEYS;
  if (type.includes("notif")) return NOTIF_KEYS;
  if (type.startsWith("task")) return TASK_KEYS;
  return [];
}

function patchAvatarData(data, userId, url) {
  if (!data) return data;
  if (Array.isArray(data)) {
    let changed = false;
    const next = data.map((row) => {
      if (!row || typeof row !== "object") return row;
      if (row.id !== userId && row.user_id !== userId) return row;
      changed = true;
      return { ...row, avatar_url: url };
    });
    return changed ? next : data;
  }
  if (typeof data !== "object") return data;
  let changed = false;
  const next = { ...data };
  for (const key of ["employees", "live", "today"]) {
    if (!Array.isArray(data[key])) continue;
    const rows = patchAvatarData(data[key], userId, url);
    if (rows !== data[key]) {
      next[key] = rows;
      changed = true;
    }
  }
  if (data.id === userId || data.user_id === userId) {
    next.avatar_url = url;
    changed = true;
  }
  return changed ? next : data;
}

export default function useRealtime() {
  const queryClient = useQueryClient();
  const pending = useRef(new Set());
  const timer = useRef(null);

  useEffect(() => {
    let ws;
    let closed = false;
    let attempts = 0;

    const flush = () => {
      timer.current = null;
      const keys = [...pending.current];
      pending.current.clear();
      keys.forEach((key) => {
        if (document.hidden && key !== "notifications") return;
        queryClient.invalidateQueries({
          queryKey: [key],
          refetchType: key === "notifications" ? "all" : "active",
        });
      });
    };

    const schedule = (type) => {
      keysFor(type).forEach((key) => pending.current.add(key));
      if (type && String(type).includes("notif")) {
        queryClient.invalidateQueries({ queryKey: ["notifications"], refetchType: "all" });
      }
      if (timer.current) return;
      timer.current = setTimeout(flush, 180);
    };

    const onVisible = () => {
      if (!document.hidden && pending.current.size) flush();
    };

    const connect = () => {
      if (closed) return;
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      ws = new WebSocket(`${proto}://${window.location.host}/ws`);
      ws.onopen = () => {
        attempts = 0;
      };
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type === "avatar.changed" && payload.user_id) {
            publishAvatar(payload.user_id, payload.avatar_url || "");
            queryClient.setQueriesData({
              predicate: (query) => {
                const key = query.queryKey?.[0];
                return key === "users" || key === "teamMembers" || key === "allEmployees" || key === "team-presence" || (key === "admin" && query.queryKey?.[1] === "employees");
              },
            }, (old) => patchAvatarData(old, payload.user_id, payload.avatar_url || ""));
            return;
          }
          schedule(payload?.type);
        } catch {
          schedule("task.changed");
        }
      };
      ws.onclose = () => {
        if (closed) return;
        attempts += 1;
        const wait = Math.min(8000, 1000 * 2 ** Math.min(attempts, 3));
        setTimeout(connect, wait);
      };
    };

    document.addEventListener("visibilitychange", onVisible);
    connect();
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (timer.current) clearTimeout(timer.current);
      ws?.close();
    };
  }, [queryClient]);
}
