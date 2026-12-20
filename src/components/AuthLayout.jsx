import React from "react";
import ThemeToggle from "@/components/ThemeToggle";
import BrandLogo from "@/components/BrandLogo";

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="min-h-[100svh] flex items-center justify-center bg-background px-4 py-8 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] relative">
      <div className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] left-3">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-5">
            <BrandLogo size={72} />
          </div>
          <h1 className="tracking-tight text-foreground">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-2 text-sm sm:text-base leading-7">{subtitle}</p>}
        </div>
        <div className="card-soft rounded-2xl p-5 sm:p-8">
          {children}
        </div>
        {footer && (
          <p className="text-center text-sm text-muted-foreground mt-6 leading-6">{footer}</p>
        )}
      </div>
    </div>
  );
}
