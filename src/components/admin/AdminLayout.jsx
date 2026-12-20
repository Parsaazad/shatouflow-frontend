import React from "react";
import { Navigate, Outlet, Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials, getDepartmentLabel } from "@/lib/constants";
import { LayoutDashboard, Users, ListTodo, AlertTriangle, BarChart3, ArrowRight, ShieldCheck } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import BrandLogo from "@/components/BrandLogo";
import useRealtime from "@/hooks/useRealtime";
import { useAvatarDirectory, useLiveAvatar } from "@/lib/liveAvatars";

const NAV_ITEMS = [
  { to: "/admin", icon: LayoutDashboard, label: "داشبورد", end: true },
  { to: "/admin/employees", icon: Users, label: "کارکنان" },
  { to: "/admin/tasks", icon: ListTodo, label: "وظایف" },
  { to: "/admin/alerts", icon: AlertTriangle, label: "هشدارها" },
  { to: "/admin/reports", icon: BarChart3, label: "گزارش‌ها" },
];

export default function AdminLayout() {
  const { user, isLoadingAuth } = useAuth();
  const location = useLocation();
  const photo = useLiveAvatar(user?.id, user?.avatar_url);
  useRealtime();
  useAvatarDirectory(user);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" dir="rtl">
        <div className="w-10 h-10 border-4 border-brand-blue-100 border-t-brand-orange rounded-full animate-spin" />
      </div>
    );
  }

  const canAccess = user?.role === "manager" || user?.role === "admin" || user?.role === "super_admin";
  if (!canAccess) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-background flex flex-col" dir="rtl">
      <header className="sticky top-0 z-40 glass-dark text-foreground shadow-lg">
        <div className="flex items-center justify-between px-4 h-16 max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-1.5 text-foreground hover:text-primary text-sm font-medium btn-press shrink-0">
              <ArrowRight className="w-4 h-4" />
              <span className="hidden sm:inline">بازگشت</span>
            </Link>
            <div className="w-px h-6 bg-border" />
            <div className="flex items-center gap-2">
              <BrandLogo size={36} wordmark subtitle="پنل مدیریت" className="text-foreground" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-foreground/80">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{getDepartmentLabel(user?.department) || "سازمان"}</span>
            </div>
            <Avatar className="w-9 h-9 border-2 border-border">
              {photo ? <AvatarImage src={photo} alt="" /> : null}
              <AvatarFallback className="bg-brand-orange text-white text-sm font-bold">{getInitials(user?.full_name)}</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      <div className="flex flex-1 max-w-7xl mx-auto w-full">
        <aside className="hidden md:flex flex-col w-60 shrink-0 p-3 gap-1 sticky top-16 h-[calc(100vh-4rem)]">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium transition-all duration-apple ease-apple min-h-11 ${isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:-translate-y-0.5"}`
                }
              >
                <item.icon className="w-4.5 h-4.5" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto p-3 rounded-xl bg-muted/50 text-[11px] text-muted-foreground leading-relaxed">
            داده‌ها بر اساس رویدادهای ثبت‌شده نمایش داده می‌شوند. این پنل ابزار نظارت شفاف است، نه نظارت پنهانی.
          </div>
        </aside>

        <div className="md:hidden px-2 py-2 overflow-x-auto scrollbar-hide sticky top-16 bg-background z-30">
          <div className="flex gap-1">
            {NAV_ITEMS.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium whitespace-nowrap transition-all duration-apple ease-apple min-h-11 ${isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`
                }
              >
                <item.icon className="w-3.5 h-3.5" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>

        <main className="flex-1 p-4 md:p-6 pb-nav-safe min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}