import React from "react";
import ReactMarkdown from "react-markdown";
import { Sparkles, Mic, AlertCircle } from "lucide-react";

const formatTime = (dateStr) => {
  if (!dateStr) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(new Date(dateStr));
  } catch {
    return "";
  }
};

export default function MessageBubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex msg-appear min-w-0 ${isUser ? "justify-start" : "justify-end"}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center text-white shrink-0 ml-2 mt-0.5 shadow-sm">
          <Sparkles className="w-4 h-4" />
        </div>
      )}
      <div className={`min-w-0 ${isUser ? "max-w-[85%] sm:max-w-md" : "max-w-[calc(100%-2.75rem)] sm:max-w-md"}`}>
        <div className={`rounded-2xl px-3.5 sm:px-4 py-2.5 overflow-hidden ${isUser ? "bg-accent text-accent-foreground shadow-[0_8px_18px_hsl(var(--accent)/0.18)] rounded-es-md" : "bg-muted text-foreground border border-border/40 shadow-soft rounded-ee-md"}`}>
          <ReactMarkdown className={`text-[13px] sm:text-sm font-medium prose prose-sm max-w-none break-words leading-relaxed ${isUser ? "text-accent-foreground [&_*]:text-accent-foreground" : "text-foreground"} [&_pre]:overflow-x-auto [&_pre]:max-w-full [&_code]:break-all [&_a]:break-all`}>
            {msg.content}
          </ReactMarkdown>
        </div>
        <div className={`flex items-center gap-1.5 mt-1 px-1 ${isUser ? "justify-start" : "justify-end"}`}>
          {msg.source === "voice" && <Mic className="w-3 h-3 text-muted-foreground" aria-label="پیام صوتی" />}
          {msg.status === "sending" && <span className="text-[10px] text-muted-foreground">در حال ارسال...</span>}
          {msg.status === "failed" && (
            <span className="text-[10px] text-destructive flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> ارسال ناموفق
            </span>
          )}
          {!msg.status && msg.created_date && (
            <span className="text-[10px] text-muted-foreground">{formatTime(msg.created_date)}</span>
          )}
        </div>
      </div>
    </div>
  );
}