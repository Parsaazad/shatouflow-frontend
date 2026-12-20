import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { PAUSE_REASONS } from "@/lib/constants";
import { Users, Zap, Wrench, Clock, Link as LinkIcon, UserCog, Coffee, MoreHorizontal, FileText, Phone, HeartHandshake, LifeBuoy, Moon } from "lucide-react";
import { VoiceLabeledField } from "@/components/FieldVoiceButton";

const iconMap = { Users, Zap, Wrench, Clock, Link: LinkIcon, UserCog, Coffee, MoreHorizontal, FileText, Phone, HeartHandshake, LifeBuoy, Moon };

export default function PauseReasonModal({ open, onClose, onSelect }) {
  const [showCustom, setShowCustom] = useState(false);
  const [customText, setCustomText] = useState("");

  useEffect(() => {
    if (open) { setShowCustom(false); setCustomText(""); }
  }, [open]);

  const submitCustom = () => {
    onSelect(customText.trim() || "Other");
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-lg">دلیل توقف را انتخاب کنید</DialogTitle>
        </DialogHeader>
        {showCustom ? (
          <div className="mt-2 fade-in">
            <VoiceLabeledField label="دلیل توقف" value={customText} onChange={(v) => setCustomText(v.slice(0, 500))} required>
              <Textarea
                autoFocus
                value={customText}
                onChange={e => setCustomText(e.target.value.slice(0, 500))}
                placeholder="دلیل توقف را بگویید یا بنویسید…"
                rows={3}
                className="rounded-xl mb-3"
              />
            </VoiceLabeledField>
            <div className="flex gap-2">
              <button onClick={() => setShowCustom(false)} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium btn-press">بازگشت</button>
              <button onClick={submitCustom} disabled={!customText.trim()} className="flex-1 py-3 rounded-xl bg-brand-orange text-white font-bold btn-press disabled:opacity-50">ثبت توقف</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 mt-2">
            {PAUSE_REASONS.map((reason) => {
              const Icon = iconMap[reason.icon] || MoreHorizontal;
              const isOther = reason.value === "Other";
              return (
                <button
                  key={reason.value}
                  onClick={() => isOther ? setShowCustom(true) : onSelect(reason.value)}
                  className="flex flex-col items-center gap-2 p-3.5 rounded-2xl border-2 border-border hover:border-brand-orange hover:bg-brand-orange-50 btn-press transition-all"
                >
                  <div className="w-11 h-11 rounded-2xl bg-brand-blue-50 flex items-center justify-center text-brand-blue">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[13px] font-medium leading-tight text-center">{reason.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}