import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AlertOctagon, Loader2 } from "lucide-react";
import { VoiceLabeledField } from "@/components/FieldVoiceButton";

export default function BlockerModal({ open, onClose, onSubmit, taskTitle }) {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!notes.trim()) return;
    setLoading(true);
    await onSubmit(notes);
    setLoading(false);
    setNotes("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-red-500" />
            گزارش مسدودی
          </DialogTitle>
        </DialogHeader>
        {taskTitle && <p className="text-sm text-muted-foreground mb-2">وظیفه: {taskTitle}</p>}
        <VoiceLabeledField label="شرح مسدودی" value={notes} onChange={setNotes} required>
          <Textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="مشکل یا مانع را بگویید یا بنویسید…"
            rows={4}
            className="rounded-xl"
            autoFocus
          />
        </VoiceLabeledField>
        <DialogFooter className="mt-4 gap-2">
          <Button variant="outline" onClick={onClose} className="rounded-xl flex-1">انصراف</Button>
          <Button onClick={handleSubmit} disabled={loading || !notes.trim()} className="rounded-xl flex-1 bg-red-500 hover:bg-red-600">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "ثبت مسدودی"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}