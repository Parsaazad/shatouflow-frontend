import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Mic, AlertTriangle, X, Play, Users, FolderPlus, ListTodo, Building2, Phone, MessageCircle } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import TaskFormModal from "@/components/TaskFormModal";
import FolderCreateModal from "@/components/FolderCreateModal";

export default function FloatingActionButton({ hidden = false }) {
  const [open, setOpen] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [showProblem, setShowProblem] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // همه کاربران می‌توانند وظیفه، پوشه و ارجاع ایجاد کنند
  const canCreate = true;

  const actions = [
    ...(canCreate ? [{ icon: ListTodo, label: "ایجاد وظیفه", color: "bg-brand-blue", onClick: () => setShowTaskForm(true) }] : []),
    ...(canCreate ? [{ icon: FolderPlus, label: "ایجاد پوشه", color: "bg-brand-blue-light", onClick: () => setShowFolderForm(true) }] : []),
    ...(canCreate ? [{ icon: Users, label: "فهرست کاربران", color: "bg-brand-blue-lighter", onClick: () => navigate("/users") }] : []),
    { icon: Play, label: "شروع کار", color: "bg-success", onClick: () => navigate("/tasks?start=true") },
    { icon: Building2, label: "ثبت پرونده", color: "bg-primary", onClick: () => navigate("/customers?new=1") },
    { icon: Mic, label: "ضبط صوتی", color: "bg-purple-500", onClick: () => navigate("/assistant") },
    { icon: AlertTriangle, label: "گزارش مشکل", color: "bg-error", onClick: () => setShowProblem(true) },
  ];

  if (hidden) return null;

  return (
    <>
      <div className="fixed bottom-[calc(var(--tabbar-h)+1rem+env(safe-area-inset-bottom,0px))] left-4 z-40 lg:bottom-6">
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <div className="flex flex-col gap-2 mb-3 relative z-40">
              {actions.map((action, i) => (
                <button
                  key={i}
                  onClick={() => { action.onClick(); setOpen(false); }}
                  className="relative z-50 stagger-item flex items-center gap-3 bg-background shadow-soft rounded-2xl pe-4 ps-1.5 py-1.5 min-h-11 btn-press [&_svg]:pointer-events-none"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className={`w-10 h-10 rounded-full ${action.color} flex items-center justify-center text-white shrink-0`}>
                    <action.icon className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium whitespace-nowrap">{action.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
        <button
          onClick={() => setOpen(!open)}
          aria-label={open ? "بستن منو" : "باز کردن منوی سریع"}
          className={`relative z-50 w-14 h-14 rounded-2xl bg-primary text-primary-foreground shadow-lift flex items-center justify-center btn-press transition-transform duration-apple ease-apple [&_svg]:pointer-events-none ${open ? "rotate-[135deg]" : ""}`}
        >
          {open ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
        </button>
      </div>

      <TaskFormModal
        open={showTaskForm}
        onClose={() => setShowTaskForm(false)}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["tasks"] })}
      />
      <FolderCreateModal
        open={showFolderForm}
        onClose={() => setShowFolderForm(false)}
      />
      {showProblem && (
        <div
          className="fixed inset-0 z-[80] bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-6"
          onClick={() => setShowProblem(false)}
          role="presentation"
        >
          <div
            className="w-full sm:max-w-sm bg-card text-card-foreground rounded-t-3xl sm:rounded-2xl border border-border/60 shadow-lift p-4 sm:p-5"
            style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="problem-report-title"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 id="problem-report-title" className="font-bold text-base">گزارش مشکل</h2>
              <button type="button" onClick={() => setShowProblem(false)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl hover:bg-muted btn-press" aria-label="بستن">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground leading-7 mb-4">برای گفتن مشکل، تماس یا واتساپ را انتخاب کنید.</p>
            <div className="flex flex-col gap-2">
              <a href="tel:+989912809433" className="min-h-11 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium btn-press">
                <Phone className="w-4 h-4" /> تماس با ۰۹۹۱۲۸۰۹۴۳۳
              </a>
              <a href="https://wa.me/989912809433" target="_blank" rel="noopener noreferrer" className="min-h-11 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-success-soft text-success text-sm font-medium btn-press">
                <MessageCircle className="w-4 h-4" /> واتساپ
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}