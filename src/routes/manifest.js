export const ROUTES = [
  { path: "/", title: "اکنون", capability: "now", roles: ["*"] },
  { path: "/tasks", title: "وظایف", capability: "tasks", roles: ["*"] },
  { path: "/customers", title: "پزشکان و کلینیک‌ها", capability: "crm", roles: ["user", "manager", "admin", "super_admin", "viewer"] },
  { path: "/orders", title: "درخواست‌ها", capability: "crm", roles: ["user", "manager", "admin", "super_admin", "viewer"] },
  { path: "/follow-ups", title: "پیگیری‌ها", capability: "crm", roles: ["user", "manager", "admin", "super_admin", "viewer"] },
  { path: "/reports", title: "گزارش‌ها", capability: "reports", roles: ["manager", "admin", "super_admin", "viewer"] },
  { path: "/dashboard", title: "داشبورد", capability: "manage", roles: ["manager", "admin", "super_admin"] },
  { path: "/admin", title: "ادمین", capability: "admin", roles: ["manager", "admin", "super_admin"] },
  { path: "/assistant", title: "دستیار صوتی", capability: "now", roles: ["*"] },
  { path: "/profile", title: "پروفایل", capability: "profile", roles: ["*"] },
];

export function canAccess(user, route) {
  if (!route?.roles || route.roles.includes("*")) return true;
  return route.roles.includes(user?.role);
}

export function titleForPath(pathname) {
  const hit = ROUTES.find((r) => r.path === pathname || (r.path !== "/" && pathname.startsWith(r.path)));
  return hit?.title || "شاتوفلو";
}
