import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Rocket, Mail, User, Loader2 } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";

export default function Setup() {
  const navigate = useNavigate();
  const [full_name, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    base44.functions.invoke("employeeAuth", { action: "checkSetup" })
      .then((res) => {
        if (!res.data?.needsSetup) navigate("/login");
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "setup",
        full_name,
        email,
      });
      if (res.data?.error) throw new Error(res.data.error);
      navigate("/login");
    } catch (err) {
      setError(err.message || "خطا در تنظیمات");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <AuthLayout
      icon={Rocket}
      title="راه‌اندازی اولیه"
      subtitle="حساب مدیر ارشد را ایجاد کنید"
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>نام و نام خانوادگی</Label>
          <div className="relative">
            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={full_name}
              onChange={(e) => setFullName(e.target.value)}
              className="pr-10 h-12"
              placeholder="نام مدیر"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>ایمیل</Label>
          <div className="relative">
            <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pr-10 h-12"
              dir="ltr"
              placeholder="email@example.com"
              required
            />
          </div>
        </div>
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 ml-2 animate-spin" />
              در حال ایجاد...
            </>
          ) : (
            "ایجاد حساب مدیر"
          )}
        </Button>
      </form>
      <div className="mt-4 p-3 rounded-lg bg-brand-blue-50 text-brand-blue text-xs leading-relaxed">
        💡 رمز عبور پیش‌فرض Rojava@1405 خواهد بود. پس از اولین ورود آن را تغییر دهید.
      </div>
    </AuthLayout>
  );
}