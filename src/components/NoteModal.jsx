import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { VoiceLabeledField } from "@/components/FieldVoiceButton";

export default function NoteModal({ open, onClose, onSubmit }) {
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!note.trim()) return;
    setLoading(true);
    await onSubmit(note);
    setLoading(false);
    setNote("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle>افزودن یادداشت</DialogTitle>
        </DialogHeader>
        <VoiceLabeledField label="یادداشت" value={note} onChange={setNote} required>
          <Textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="یادداشت را بگویید یا بنویسید…"
            rows={4}
            className="rounded-xl"
            autoFocus
          />
        </VoiceLabeledField>
        <DialogFooter className="mt-4 gap-2">
          <Button variant="outline" onClick={onClose} className="rounded-xl flex-1">انصراف</Button>
          <Button onClick={handleSubmit} disabled={loading || !note.trim()} className="rounded-xl flex-1 bg-brand-orange hover:bg-brand-orange-dark">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "ثبت یادداشت"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}