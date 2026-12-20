import React, { useEffect, useState } from "react";
import { Outlet, Link, NavLink } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import BottomNav from "./BottomNav";
import FloatingActionButton from "./FloatingActionButton";
import TimerBar from "./TimerBar";
import NotificationBell from "./NotificationBell";
import ThemeToggle from "./ThemeToggle";
import BrandLogo from "./BrandLogo";
import { getInitials } from "@/lib/constants";
import { useAvatarDirectory, useLiveAvatar } from "@/lib/liveAvatars";
import usePresence from "@/hooks/usePresence";
import useRealtime from "@/hooks/useRealtime";
import { useLocation } from "react-router-dom";
import {
  Home, ListTodo, BarChart3, User, LayoutDashboard, Eye,
  Users, Calendar as CalendarIcon, Sparkles, ShieldCheck, Building2, ClipboardList, Clock3,
  Menu, X, Mic, ClipboardCheck,
} from "lucide-react";
import { getWorkspaceProfile, workspaceShowsOrders } from "@/lib/workspaceProfile";

const MAIN_NAV = [
  { to: "/", icon: Home, label: "اکنون", end: true },
  { to: "/tasks", icon: ListTodo, label: "وظایف" },
  { to: "/assistant", icon: Mic, label: "دستیار صوتی" },
  { to: "/follow-ups", icon: Clock3, label: "پیگیری‌ها" },
  { to: "/customers", icon: Building2, label: "پزشکان" },
  { to: "/calendar", icon: CalendarIcon, label: "تقویم" },
  { to: "/sop", icon: ClipboardCheck, label: "رویه شغلی" },
  { to: "/profile", icon: User, label: "پروفایل" },
];

const MANAGER_NAV = [
  { to: "/dashboard", icon: LayoutDashboard, label: "داشبورد مدیریت" },
  { to: "/orders", icon: ClipboardList, label: "درخواست‌ها" },
  { to: "/transparency", icon: Eye, label: "مرکز شفافیت" },
  { to: "/team-tasks", icon: ListTodo, label: "وظایف تیم" },
  { to: "/team", icon: Users, label: "مدیریت تیم" },
  { to: "/reports", icon: BarChart3, label: "گزارش‌ها" },
  { to: "/report-agent", icon: Sparkles, label: "دستیار گزارش‌گیر" },
  { to: "/admin", icon: ShieldCheck, label: "پنل ادمین" },
];

function NavItem({ to, icon: Icon, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm min-h-11 btn-press ${
          isActive
            ? "bg-primary text-primary-foreground font-semibold"
            : "text-sidebar-foreground/80 hover:bg-sidebar-accent"
        }`
      }
    >
      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </NavLink>
  );
}

function SidebarContent({ user, isManager }) {
  const profile = getWorkspaceProfile(user);
  const photo = useLiveAvatar(user?.id, user?.avatar_url);
  const showOrdersInMain = workspaceShowsOrders(user, isManager) && !isManager;
  const mainItems = showOrdersInMain
    ? [
        ...MAIN_NAV.slice(0, 5),
        { to: "/orders", icon: ClipboardList, label: "درخواست‌ها" },
        ...MAIN_NAV.slice(5),
      ]
    : MAIN_NAV;
  return (
    <>
            <Link to="/" className="flex items-center px-4 h-16 pe-12">
        <BrandLogo size={40} wordmark subtitle="هلدینگ روژآوا" />
      </Link>
      <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="منوی اصلی">
        {mainItems.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
        {isManager && (
          <div className="pt-4 mt-3">
            <p className="px-3 mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">مدیریت</p>
            {MANAGER_NAV.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </div>
        )}
      </nav>
      <div className="p-4">
        <Link to="/profile" className="flex items-center gap-3 rounded-2xl p-2 neu-raised hover:shadow-lift transition-all duration-apple ease-apple min-h-11">
          <Avatar className="w-9 h-9">
            {photo ? <AvatarImage src={photo} alt="" /> : null}
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
              {getInitials(user?.full_name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{user?.full_name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{profile.headline}</p>
          </div>
        </Link>
      </div>
    </>
  );
}

export default function Layout() {
  const { user, isLoadingAuth } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerPhoto = useLiveAvatar(user?.id, user?.avatar_url);
  usePresence();
  useRealtime();
  useAvatarDirectory(user);
  const isManager = user?.role === "manager" || user?.role === "super_admin" || user?.role === "admin" || user?.role === "viewer";
  const isTasksIndex = location.pathname === "/tasks";
  const isCalendar = location.pathname === "/calendar";

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background" dir="rtl">
        <div className="w-10 h-10 border-2 border-border border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-[100dvh] bg-background flex overflow-hidden" dir="rtl">
      <aside className="hidden lg:flex w-64 shrink-0 flex-col chrome-glass text-sidebar-foreground border-e">
        <SidebarContent user={user} isManager={isManager} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="منوی ناوبری">
          <button
            type="button"
            className="absolute inset-0 bg-black/40 nav-drawer-overlay"
            aria-label="بستن منو"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute top-0 bottom-0 right-0 w-[min(20rem,88vw)] flex flex-col chrome-glass text-sidebar-foreground nav-drawer-panel rounded-s-2xl pt-safe">
            <button
              type="button"
              className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] left-3 z-10 min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl hover:bg-sidebar-accent btn-press"
              aria-label="بستن منو"
              onClick={() => setMenuOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent user={user} isManager={isManager} />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <header className="sticky top-0 z-[60] chrome-glass-light pt-safe">
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 h-14 w-full">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                className="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl neu-raised btn-press"
                aria-label={menuOpen ? "بستن منو" : "باز کردن منو"}
                aria-expanded={menuOpen}
                onClick={() => {
                  if (document.body.dataset.sheetOpen === "1") {
                    window.dispatchEvent(new Event("optiflow:dismiss-sheet"));
                    window.setTimeout(() => setMenuOpen(true), 320);
                    return;
                  }
                  setMenuOpen((open) => !open);
                }}
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <Link to="/" className="flex items-center btn-press min-h-11" aria-label="صفحه اصلی">
                <BrandLogo size={32} wordmark subtitle="" />
              </Link>
            </div>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <NotificationBell />
              <Link to="/profile" className="btn-press lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center" aria-label="پروفایل">
                <Avatar className="w-9 h-9">
                  {headerPhoto ? <AvatarImage src={headerPhoto} alt="" /> : null}
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                    {getInitials(user?.full_name)}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </div>
          </div>
        </header>

        <TimerBar />

        <main className={`flex-1 min-h-0 ${isTasksIndex ? "overflow-hidden flex flex-col pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom,0px))] lg:pb-3" : isCalendar ? "overflow-y-auto lg:overflow-hidden flex flex-col pb-nav-safe lg:pb-3" : "overflow-y-auto overscroll-contain pb-nav-safe lg:pb-8"}`}>
          <div className={`${isTasksIndex ? "flex-1 min-h-0 flex flex-col overflow-hidden px-3 sm:px-4 w-full" : isCalendar ? "w-full max-w-3xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:flex-1 lg:h-full lg:min-h-0 lg:overflow-hidden" : "max-w-3xl lg:max-w-7xl mx-auto w-full px-4 sm:px-6"}`}>
            <Outlet />
          </div>
        </main>

        <FloatingActionButton hidden={isTasksIndex || location.pathname === "/assistant" || location.pathname.startsWith("/report-agent")} />
        <div className="lg:hidden">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}
