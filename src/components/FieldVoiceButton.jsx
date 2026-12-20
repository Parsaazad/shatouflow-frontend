import React, { useEffect } from "react";
import { useVoiceRecorder } from "@/lib/useVoiceRecorder";
import { Mic, Square, Loader2, AlertCircle } from "lucide-react";
import { formatTimer } from "@/lib/constants";

export default function FieldVoiceButton({ value, onChange, label = "فیلد", className = "" }) {
  const { recording, recordingTime, transcribing, error, startRecording, stopAndTranscribe, cancelRecording, clearError } = useVoiceRecorder();

  useEffect(() => {
    return () => { if (recording) cancelRecording(); };
  }, [recording, cancelRecording]);

  const handleClick = async () => {
    if (transcribing) return;
    if (error) clearError();
    if (recording) {
      const transcript = await stopAndTranscribe();
      if (transcript) {
        onChange(value && value.trim() ? `${value.trim()} ${transcript}` : transcript);
      }
    } else {
      try { await startRecording(); } catch { /* error set in hook */ }
    }
  };

  return (
    <div className={`flex flex-col items-end gap-1 ${className}`}>
      <div className="flex items-center gap-1.5">
        {recording && (
          <span className="text-[11px] text-destructive font-mono tabular-nums">{formatTimer(recordingTime)}</span>
        )}
        {transcribing && !recording && (
          <span className="text-[11px] text-muted-foreground">در حال تبدیل گفتار…</span>
        )}
        <button
          type="button"
          onClick={handleClick}
          disabled={transcribing}
          aria-pressed={recording}
          aria-label={recording ? `توقف ضبط و تبدیل برای ${label}` : `گفتار به متن برای ${label}`}
          className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center btn-press touch-target ${
            recording ? "bg-destructive text-destructive-foreground timer-pulse" : "bg-primary/15 text-primary hover:bg-primary/25"
          } disabled:opacity-50`}
        >
          {transcribing ? <Loader2 className="w-4 h-4 animate-spin" /> : recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
      </div>
      {error && (
        <div className="flex items-center gap-1 text-[11px] text-destructive max-w-[16rem]" role="alert">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export function VoiceLabeledField({ label, value, onChange, required, children }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 min-h-11">
        <span className="text-sm font-medium">
          {label}
          {required ? <span className="text-destructive"> *</span> : null}
        </span>
        <FieldVoiceButton value={value} onChange={onChange} label={label} />
      </div>
      {children}
    </div>
  );
}
