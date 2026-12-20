import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { ListChecks, Plus, Trash2, Check, Loader2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";

export default function TaskStages({ task, user, canEdit }) {
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [pendingStage, setPendingStage] = useState(null);

  const { data: stages = [], refetch } = useQuery({
    queryKey: ["taskStages", task.id],
    queryFn: () => base44.entities.TaskStage.filter({ task_id: task.id }, "order_index", 100),
    enabled: !!task?.id,
  });

  const doneCount = stages.filter(s => s.status === "done").length;

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      await base44.entities.TaskStage.create({
        task_id: task.id,
        title: newTitle.trim(),
        order_index: stages.length,
        status: "todo",
        created_by_id: user.id,
        created_by_name: user.full_name,
      });
      setNewTitle("");
      await refetch();
    } catch (e) { console.error(e); }
    setAdding(false);
  };

  const toggleStage = async (stage) => {
    if (!canEdit) return;
    const done = stage.status !== "done";
    await base44.entities.TaskStage.update(stage.id, {
      status: done ? "done" : "todo",
      completed_at: done ? new Date().toISOString() : null,
    });
    refetch();
  };

  const removeStage = async () => {
    const stage = pendingStage;
    setPendingStage(null);
    if (!stage) return;
    await base44.entities.TaskStage.delete(stage.id);
    refetch();
  };

  if (stages.length === 0 && !canEdit) return null;

  return (
    <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 mb-4 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-brand-blue" /> مراحل انجام کار
        </h3>
        {stages.length > 0 && (
          <span className="text-[11px] text-muted-foreground">
            {doneCount.toLocaleString("fa-IR")} از {stages.length.toLocaleString("fa-IR")} مرحله
          </span>
        )}
      </div>

      {stages.length > 0 && (
        <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-3">
          <div className="h-full bg-brand-blue rounded-full transition-all" style={{ width: `${stages.length ? (doneCount / stages.length) * 100 : 0}%` }} />
        </div>
      )}

      <div className="space-y-1.5">
        {stages.map(stage => (
          <div key={stage.id} className="flex items-center gap-2 group">
            <button
              onClick={() => toggleStage(stage)}
              disabled={!canEdit}
              className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 btn-press transition-colors ${
                stage.status === "done" ? "bg-success border-success text-white" : "border-border hover:border-brand-blue"
              }`}
            >
              {stage.status === "done" && <Check className="w-3.5 h-3.5" />}
            </button>
            <span className={`text-sm flex-1 ${stage.status === "done" ? "line-through text-muted-foreground" : ""}`}>{stage.title}</span>
            {canEdit && (
              <button onClick={() => setPendingStage(stage)} className="text-muted-foreground/40 hover:text-error btn-press p-1">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {canEdit && task.status !== "Done" && (
        <div className="flex gap-2 mt-3">
          <input
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") handleAdd(); }}
            placeholder="افزودن مرحله جدید..."
            className="flex-1 bg-muted/50 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
          <button onClick={handleAdd} disabled={!newTitle.trim() || adding} className="w-9 h-9 rounded-xl bg-brand-blue text-white flex items-center justify-center btn-press disabled:opacity-50 shrink-0">
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          </button>
        </div>
      )}
      <ConfirmDialog
        open={!!pendingStage}
        title="حذف مرحله"
        message={`مرحله «${pendingStage?.title || ""}» حذف شود؟`}
        onConfirm={removeStage}
        onCancel={() => setPendingStage(null)}
      />
    </div>
  );
}