import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { DEPARTMENTS } from "@/lib/constants";
import { Loader2, UserPlus, Copy, Check, Link as LinkIcon } from "lucide-react";

export default function AddMemberModal({ open, onClose, managerId, managerName, onSaved }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdLink, setCreatedLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    role: "user",
    department: "",
    job_title: "",
    additional_role: "",
    manager_id: managerId || "",
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await base44.functions.invoke("employeeAuth", { action: "listEmployees", employee_id: user.id });
      return res.data?.employees || [];
    },
    enabled: open && !!user,
  });

  useEffect(() => {
    if (open) {
      setForm({
        full_name: "",
        email: "",
        role: "user",
        department: user?.department || "",
        job_title: "",
        additional_role: "",
        manager_id: managerId || "",
      });
      setError("");
      setCreatedLink("");
      setCopied(false);
    }
  }, [open, managerId, user]);

  const handleSubmit = async () => {
    if (!form.full_name.trim() || !form.email.trim()) {
      setError("نام و ایمیل الزامی است");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "addEmployee",
        admin_employee_id: user.id,
        ...form,
      });
      if (res.data?.error) throw new Error(res.data.error);

      const emp = res.data.employee;
      const link = `${window.location.origin}/login?email=${encodeURIComponent(emp.email)}`;
      setCreatedLink(link);
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSaved?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message || "خطا در ایجاد کاربر");
    }
    setLoading(false);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(createdLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-brand-orange" />
            {managerId ? `افزودن زیرمجموعه به ${managerName}` : "افزودن نیروی جدید"}
          </DialogTitle>
        </DialogHeader>

        {createdLink ? (
          <div className="space-y-4 py-2">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="font-bold text-sm mb-1">کاربر با موفقیت ایجاد شد!</h3>
              <p className="text-xs text-muted-foreground">لینک ورود و رمز عبور پیش‌فرض را برای کاربر بفرستید:</p>
            </div>

            <div className="bg-brand-blue-50 rounded-xl p-3 space-y-2">
              <div>
                <p className="text-[11px] text-muted-foreground mb-1">لینک ورود:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[11px] bg-card text-card-foreground rounded-lg px-2 py-1.5 truncate" dir="ltr">{createdLink}</code>
                  <Button size="icon" variant="outline" onClick={copyLink} className="shrink-0 h-8 w-8">
                    {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground mb-1">رمز عبور پیش‌فرض:</p>
                <code className="text-sm font-mono bg-card text-card-foreground rounded-lg px-2 py-1.5 block" dir="ltr">Rojava@1405</code>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
              کاربر با این ایمیل و رمز عبور وارد می‌شود و سپس رمز عبور شخصی خود را تعیین می‌کند.
            </p>

            <Button className="w-full bg-brand-orange hover:bg-brand-orange-dark" onClick={onClose}>
              تمام
            </Button>
          </div>
        ) : (
          <div className="space-y-3 mt-2">
            <div>
              <Label className="text-xs">نام و نام خانوادگی</Label>
              <Input
                value={form.full_name}
                onChange={e => setForm({ ...form, full_name: e.target.value })}
                placeholder="مثلاً: علی رضایی"
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs">ایمیل</Label>
              <Input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="email@example.com"
                className="mt-1"
                dir="ltr"
              />
            </div>

            {isAdmin && (
              <div>
                <Label className="text-xs">نقش سیستمی</Label>
                <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="super_admin">مدیر ارشد (دسترسی کامل)</SelectItem>
                    <SelectItem value="admin">مدیر کل</SelectItem>
                    <SelectItem value="manager">مدیر</SelectItem>
                    <SelectItem value="viewer">ناظر (فقط مشاهده فعالیت‌ها و گزارش‌ها)</SelectItem>
                    <SelectItem value="user">کارمند</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <Label className="text-xs">دپارتمان</Label>
              <Select value={form.department} onValueChange={v => setForm({ ...form, department: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="انتخاب دپارتمان" /></SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">عنوان شغلی</Label>
              <Input
                value={form.job_title}
                onChange={e => setForm({ ...form, job_title: e.target.value })}
                placeholder="مثلاً: کارشناس مارکتینگ"
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs">نقش جانبی (اختیاری)</Label>
              <Input
                value={form.additional_role}
                onChange={e => setForm({ ...form, additional_role: e.target.value })}
                placeholder="مثلاً: مدیر لاین شاتو"
                className="mt-1"
              />
            </div>

            {isAdmin && !managerId && (
              <div>
                <Label className="text-xs">مدیر مستقیم (اختیاری)</Label>
                <Select value={form.manager_id} onValueChange={v => setForm({ ...form, manager_id: v })}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="بدون مدیر" /></SelectTrigger>
                  <SelectContent>
                    {users.filter(u => u.id !== user?.id).map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}

            <div className="bg-brand-blue-50 text-brand-blue text-[11px] p-2.5 rounded-lg leading-relaxed">
              ℹ️ پس از ثبت، لینک ورود و رمز عبور پیش‌فرض (Rojava@1405) نمایش داده می‌شود. هیچ ایمیلی ارسال نمی‌شود.
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={onClose} disabled={loading}>انصراف</Button>
              <Button className="flex-1 bg-brand-orange hover:bg-brand-orange-dark" onClick={handleSubmit} disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "ثبت کاربر"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}