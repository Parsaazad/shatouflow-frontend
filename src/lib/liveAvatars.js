import { useSyncExternalStore, useEffect } from "react";
import { base44 } from "@/api/base44Client";

const urls = new Map();
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener());
}

export function seedAvatar(id, url) {
  if (!id || urls.has(id)) return;
  urls.set(id, url || "");
  emit();
}

export function seedAvatars(rows) {
  let changed = false;
  for (const row of rows || []) {
    if (!row?.id || urls.has(row.id)) continue;
    urls.set(row.id, row.avatar_url || "");
    changed = true;
  }
  if (changed) emit();
}

export function publishAvatar(id, url) {
  if (!id) return;
  const next = url || "";
  if (urls.get(id) === next) return;
  urls.set(id, next);
  emit();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLiveAvatar(id, fallback = "") {
  const live = useSyncExternalStore(
    subscribe,
    () => (id ? urls.get(id) : undefined),
    () => undefined,
  );
  if (!id) return fallback || "";
  if (live === undefined) return fallback || "";
  return live;
}

export function useAvatarDirectory(user) {
  useEffect(() => {
    if (!user?.id) return undefined;
    publishAvatar(user.id, user.avatar_url || "");
    let cancelled = false;
    base44.functions.invoke("employeeAuth", { action: "listAllEmployees" }).then((res) => {
      if (cancelled) return;
      seedAvatars(res.data?.employees || []);
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.avatar_url]);
}
