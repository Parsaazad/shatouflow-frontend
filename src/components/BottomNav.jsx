import React from "react";
import { NavLink } from "react-router-dom";
import { Home, ListTodo, Building2, Clock3, User } from "lucide-react";

const navItems = [
  { to: "/", icon: Home, label: "اکنون" },
  { to: "/tasks", icon: ListTodo, label: "وظایف" },
  { to: "/follow-ups", icon: Clock3, label: "پیگیری" },
  { to: "/customers", icon: Building2, label: "پزشکان" },
  { to: "/profile", icon: User, label: "من" },
];

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 chrome-glass-light border-t pb-safe" aria-label="ناوبری اصلی">
      <div className="flex items-stretch justify-around min-h-[3.25rem] max-w-lg mx-auto px-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `relative flex flex-1 flex-col items-center justify-center gap-0.5 min-h-11 px-1 py-1 rounded-xl btn-press touch-target ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className="w-6 h-6"
                  strokeWidth={isActive ? 2.5 : 1.85}
                  aria-hidden="true"
                />
                <span className={`text-[11px] leading-none ${isActive ? "font-semibold" : "font-medium"}`}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
