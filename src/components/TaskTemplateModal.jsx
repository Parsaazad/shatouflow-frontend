import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Loader2 } from "lucide-react";
import { getPriorityConfig } from "@/lib/constants";

const TEMPLATE_ICONS = {
  meeting: "📅",
  report: "📊",
  follow_up: "📞",
  content: "✍️",
  seo: "🔍",
  design: "🎨",
  email: "📧",
  call: "☎️",
  review: "👀",
  update: "🔄",
  planning: "📋",
  research: "🔬",
};

export default function TaskTemplateModal({ open, onClose, onCreated }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(null);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["taskTemplates"],
    queryFn: () => base44.entities.TaskTemplate.list("-created_date", 50),
  });

  const handleSelect = async (template) => {
    setCreating(template.id);
    try {
      await base44.entities.Task.create({
        title: template.title,
        description: template.description || "",
        task_type: template.task_type || "Unplanned Work",
        department: template.department || user?.department || "Operations",
        priority: template.priority || "Medium",
        estimated_time: template.estimated_time || 0,
        tags: template.tags || [],
        assigned_to_id: user.id,
        assigned_to_name: user.full_name,
        creator_id: user.id,
        creator_name: user.full_name,
        status: "To Do",
      });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      onCreated?.();
      onClose();
    } catch (e) {
      console.error(e);
    }
    setCreating(null);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle>قالب‌های آماده</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : templates.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">قالبی موجود نیست</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 mt-2">
            {templates.map(t => {
              const priority = getPriorityConfig(t.priority);
              return (
                <button
                  key={t.id}
                  onClick={() => handleSelect(t)}
                  disabled={creating === t.id}
                  className="card-soft p-4 text-right btn-press hover:border-brand-orange transition-all disabled:opacity-50"
                >
                  <div className="text-2xl mb-2">{TEMPLATE_ICONS[t.icon] || "📋"}</div>
                  <h4 className="font-semibold text-sm mb-1">{t.title}</h4>
                  {t.description && <p className="text-[11px] text-muted-foreground line-clamp-2 mb-2">{t.description}</p>}
                  <div className="flex items-center gap-2 flex-wrap">
                    {t.priority && (
                      <span className="flex items-center gap-1 text-[10px]" style={{ color: priority.color }}>
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
                        {priority.label}
                      </span>
                    )}
                    {t.estimated_time > 0 && (
                      <span className="text-[10px] text-muted-foreground">{Math.round(t.estimated_time / 60).toLocaleString("fa-IR")} دقیقه</span>
                    )}
                  </div>
                  {creating === t.id && <Loader2 className="w-4 h-4 animate-spin mt-2 text-brand-orange" />}
                </button>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}