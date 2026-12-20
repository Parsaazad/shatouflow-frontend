import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, CheckCircle2, FolderPlus } from "lucide-react";

const COLORS = [
  { value: "blue", label: "آبی", class: "bg-brand-blue" },
  { value: "orange", label: "نارنجی", class: "bg-brand-orange" },
  { value: "green", label: "سبز", class: "bg-green-500" },
  { value: "purple", label: "بنفش", class: "bg-purple-500" },
  { value: "red", label: "قرمز", class: "bg-red-500" },
  { value: "yellow", label: "زرد", class: "bg-yellow-500" },
  { value: "slate", label: "خاکستری", class: "bg-slate-400" },
];

export default function FolderCreateModal({ open, onClose }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [color, setColor] = useState("blue");
  const [isShared, setIsShared] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setColor("blue");
      setIsShared(false);
      setSaved(false);
      setLoading(false);
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      await base44.entities.Folder.create({
        name: name.trim(),
        creator_id: user.id,
        creator_name: user.full_name,
        color,
        sort_order: 0,
        is_shared: isShared,
      });
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ["folders"] });
      setTimeout(() => onClose(), 600);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-2xl">
        {saved ? (
          <div className="py-12 flex flex-col items-center gap-3 fade-in">
            <CheckCircle2 className="w-14 h-14 text-success" />
            <p className="font-bold text-lg">پوشه ایجاد شد</p>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-brand-blue" />
                ایجاد پوشه جدید
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <Label className="mb-1.5 block text-sm">نام پوشه *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && name.trim()) handleSubmit(); }}
                  placeholder="مثلاً: پروژه‌های مهم"
                  className="rounded-xl h-12"
                  autoFocus
                />
              </div>
              <div>
                <Label className="mb-2 block text-sm">رنگ پوشه</Label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setColor(c.value)}
                      className={`w-10 h-10 rounded-full ${c.class} btn-press transition-all ${
                        color === c.value ? "ring-4 ring-offset-2 ring-brand-orange/40 scale-110" : ""
                      }`}
                      aria-label={c.label}
                    />
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-3 cursor-pointer bg-muted/40 rounded-xl px-3 py-3">
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                  className="w-4 h-4 accent-brand-orange"
                />
                <div>
                  <p className="text-sm font-medium">اشتراک‌گذاری با تیم</p>
                  <p className="text-[11px] text-muted-foreground">اعضای تیم می‌توانند این پوشه را ببینند</p>
                </div>
              </label>
            </div>
            <DialogFooter className="mt-4 gap-2">
              <Button variant="outline" onClick={onClose} disabled={loading} className="rounded-xl flex-1 h-12">انصراف</Button>
              <Button onClick={handleSubmit} disabled={loading || !name.trim()} className="rounded-xl flex-1 h-12 bg-brand-blue hover:bg-brand-blue-light font-bold">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "ایجاد پوشه"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}