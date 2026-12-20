import React, { useEffect, useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useVoiceRecorder } from "@/lib/useVoiceRecorder";
import { Mic, Square, Loader2, Trash2 } from "lucide-react";
import { formatTimer } from "@/lib/constants";
import VoicePlayer from "@/components/VoicePlayer";

export default function TaskVoiceRecorder({ voiceNotes = [], onChange, creatorName }) {
  const { recording, recordingTime, transcribing, startRecording, stopAndGetUrl, cancelRecording } = useVoiceRecorder();
  const [pendingIndex, setPendingIndex] = useState(null);

  useEffect(() => {
    return () => { if (recording) cancelRecording(); };
  }, [recording, cancelRecording]);

  const handleStop = async () => {
    try {
      const result = await stopAndGetUrl();
      if (result && result.file_url) {
        onChange([...voiceNotes, {
          file_url: result.file_url,
          transcript: result.transcript || "",
          created_at: new Date().toISOString(),
        }]);
      }
    } catch (e) {
      console.error("Voice recording failed:", e);
    }
  };

  const handleDelete = () => {
    if (pendingIndex == null) return;
    onChange(voiceNotes.filter((_, i) => i !== pendingIndex));
    setPendingIndex(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3 bg-muted/30 rounded-xl p-2.5">
        <button
          type="button"
          onClick={recording ? handleStop : startRecording}
          disabled={transcribing}
          className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center btn-press disabled:opacity-50 transition-all shadow-md ${
            recording ? "bg-red-500 text-white timer-pulse shadow-red-500/20" : "bg-brand-orange text-white shadow-brand-orange/20"
          }`}
        >
          {transcribing ? <Loader2 className="w-5 h-5 animate-spin" /> : recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        <div className="flex-1 min-w-0">
          {recording ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-red-500">در حال ضبط...</span>
              <span className="font-mono text-sm text-muted-foreground">{formatTimer(recordingTime)}</span>
              <button type="button" onClick={handleStop} className="text-xs font-medium text-brand-orange mr-auto">توقف و ثبت</button>
              <button type="button" onClick={cancelRecording} className="text-xs text-muted-foreground">لغو</button>
            </div>
          ) : transcribing ? (
            <span className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> در حال تبدیل صوت به متن...
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">برای ضبط دستورالعمل صوتی، دکمه را بزنید</span>
          )}
        </div>
      </div>

      {voiceNotes.length > 0 && (
        <div className="space-y-2">
          {voiceNotes.map((vn, i) => (
            <div key={i} className="relative group">
              <VoicePlayer
                src={vn.file_url}
                transcript={vn.transcript}
                senderName={creatorName}
                createdAt={vn.created_at}
                compact
              />
              <button
                type="button"
                onClick={() => setPendingIndex(i)}
                className="absolute top-2 left-2 w-7 h-7 rounded-lg bg-card/90 text-error flex items-center justify-center btn-press shadow-sm border border-border/40"
                title="حذف"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={pendingIndex != null}
        title="حذف صدای ضبط‌شده"
        message="این فایل صوتی حذف شود؟"
        onConfirm={handleDelete}
        onCancel={() => setPendingIndex(null)}
      />
    </div>
  );
}