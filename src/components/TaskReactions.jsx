import React, { useState } from "react";
import { formatPersianDateTime } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import { Smile, Send, Loader2 } from "lucide-react";

const QUICK_REPLIES = [
  "متوجه شدم",
  "اوکی",
  "در حال انجام",
  "نیاز به زمان بیشتر دارم",
];

const EMOJIS = ["👍", "❤️", "👀", "🙏", "⏰", "✅"];

export default function TaskReactions({ task, onAddReaction, onAddReply }) {
  const [replyText, setReplyText] = useState("");
  const [pendingReaction, setPendingReaction] = useState(null);
  const [pendingReply, setPendingReply] = useState(false);

  const reactions = task.comments?.filter(c => c.is_reaction) || [];
  const replies = task.comments?.filter(c => !c.is_reaction && c.is_quick_reply) || [];

  const handleReaction = async (emoji) => {
    setPendingReaction(emoji);
    try {
      await onAddReaction?.(emoji);
    } catch (e) { /* ignore */ }
    setPendingReaction(null);
  };

  const handleQuickReply = async (text) => {
    setReplyText("");
    setPendingReply(true);
    try {
      await onAddReply?.(text, true);
    } catch (e) { /* ignore */ }
    setPendingReply(false);
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    setPendingReply(true);
    try {
      await onAddReply?.(replyText.trim(), false);
      setReplyText("");
    } catch (e) { /* ignore */ }
    setPendingReply(false);
  };

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-3 flex-wrap">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground ml-1">
          <Smile className="w-3.5 h-3.5" /> استیکر
        </span>
        {EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => handleReaction(e)}
            disabled={!!pendingReaction}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-xl bg-muted/50 hover:bg-muted btn-press text-lg disabled:opacity-50"
            aria-label={`واکنش ${e}`}
          >
            {pendingReaction === e ? <Loader2 className="w-4 h-4 animate-spin" /> : e}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 flex-wrap mb-3">
        {QUICK_REPLIES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => handleQuickReply(r)}
            disabled={pendingReply}
            className="min-h-11 text-[11px] font-medium text-brand-blue bg-brand-blue-50 px-2.5 rounded-xl btn-press disabled:opacity-50"
          >
            {r}
          </button>
        ))}
      </div>

      {(reactions.length > 0 || replies.length > 0) && (
        <div className="space-y-2 mb-3">
          {reactions.map((r, i) => (
            <div key={`r-${i}`} className="flex items-center gap-2 bg-muted/30 rounded-lg px-3 py-1.5">
              <span className="text-lg">{r.content}</span>
              <UserAvatar id={r.user_id} name={r.user_name} className="w-5 h-5 rounded-full bg-brand-blue text-white text-[9px] font-bold" />
              <span className="text-[11px] text-muted-foreground">{r.user_name}</span>
              <span className="text-[10px] text-muted-foreground/60 mr-auto" dir="auto">{formatPersianDateTime(r.created_at)}</span>
            </div>
          ))}
          {replies.map((r, i) => (
            <div key={`q-${i}`} className="bg-muted/30 rounded-lg px-3 py-2">
              <div className="flex items-center gap-2 mb-1">
                <UserAvatar id={r.user_id} name={r.user_name} className="w-5 h-5 rounded-full bg-brand-blue text-white text-[9px] font-bold" />
                <span className="text-[11px] font-medium">{r.user_name}</span>
                <span className="text-[10px] text-muted-foreground/60 mr-auto" dir="auto">{formatPersianDateTime(r.created_at)}</span>
              </div>
              <p className="text-xs text-foreground pr-7">{r.content}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          value={replyText}
          onChange={e => setReplyText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && replyText.trim()) handleSendReply(); }}
          disabled={pendingReply}
          placeholder="پاسخ کوتاه..."
          className="flex-1 h-10 bg-muted/50 rounded-xl px-3 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30 disabled:opacity-50"
        />
        <button
          onClick={handleSendReply}
          disabled={!replyText.trim() || pendingReply}
          className="w-10 h-10 rounded-xl bg-brand-orange text-white flex items-center justify-center btn-press disabled:opacity-50 shrink-0"
          aria-label="ارسال پاسخ"
        >
          {pendingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}