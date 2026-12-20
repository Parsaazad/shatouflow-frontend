import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { ChevronRight, Send, MessageSquare, FileText, Loader2, HelpCircle } from "lucide-react";
import FieldVoiceButton from "@/components/FieldVoiceButton";
import { getStatusConfig, getPriorityConfig, formatPersianDateTime } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import InlineText from "@/components/InlineText";
import CodeTextInput from "@/components/CodeTextInput";

export default function TaskDiscussion() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [isQuestion, setIsQuestion] = useState(false);
  const messagesEndRef = useRef(null);

  const { data: task, isLoading } = useQuery({
    queryKey: ["task", id],
    queryFn: () => base44.entities.Task.get(id),
    enabled: !!id,
    refetchInterval: 10000,
  });

  const messages = (task?.comments || [])
    .filter(c => !c.is_reaction && !c.is_quick_reply)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // علامت‌گذاری پیام‌ها به‌عنوان خوانده‌شده
  const commentsLength = task?.comments?.length || 0;
  useEffect(() => {
    if (!task || !user) return;
    const markRead = async () => {
      try {
        const existing = await base44.entities.TaskReadState.filter({ task_id: id, user_id: user.id }, "-created_date", 1);
        const now = new Date().toISOString();
        if (existing.length > 0) {
          await base44.entities.TaskReadState.update(existing[0].id, { last_read_at: now });
        } else {
          await base44.entities.TaskReadState.create({ task_id: id, user_id: user.id, last_read_at: now });
        }
        queryClient.invalidateQueries({ queryKey: ["readStates", user.id] });
      } catch (e) { /* non-critical */ }
    };
    markRead();
  }, [id, user?.id, commentsLength]);

  const handleSend = async () => {
    if (!message.trim() || sending) return;
    const text = message.trim();
    const wasQuestion = isQuestion;
    setMessage("");
    setIsQuestion(false);
    setSending(true);
    try {
      const t = await base44.entities.Task.get(id);
      const newComment = {
        user_id: user.id,
        user_name: user.full_name,
        content: text,
        created_at: new Date().toISOString(),
        is_question: wasQuestion,
      };
      await base44.entities.Task.update(id, {
        comments: [...(t.comments || []), newComment],
      });
      queryClient.invalidateQueries({ queryKey: ["task", id] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    } catch (e) {
      console.error(e);
      setMessage(text);
      setIsQuestion(wasQuestion);
    }
    setSending(false);
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="skeleton h-8 w-24 mb-4" />
        <div className="skeleton h-6 w-3/4 mb-3" />
        <div className="skeleton h-32 w-full rounded-2xl mb-4" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-4 text-center text-muted-foreground py-16">
        <MessageSquare className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p>وظیفه یافت نشد</p>
      </div>
    );
  }

  const status = getStatusConfig(task.status);
  const priority = getPriorityConfig(task.personal_priority || task.priority);
  const canPost = user?.role !== "viewer";

  // گروه‌بندی پیام‌ها بر اساس روز
  const groupedMessages = [];
  let lastDate = null;
  messages.forEach(m => {
    const d = new Date(m.created_at).toLocaleDateString("fa-IR");
    if (d !== lastDate) {
      groupedMessages.push({ type: "separator", date: d });
      lastDate = d;
    }
    groupedMessages.push({ type: "message", ...m });
  });

  return (
    <div className="flex flex-col" style={{ height: "calc(100dvh - 8rem - env(safe-area-inset-bottom))" }}>
      {/* هدر */}
      <div className="bg-card text-card-foreground border-b border-border/60 px-4 py-3 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground btn-press shrink-0">
            <ChevronRight className="w-4 h-4" /> بازگشت
          </button>
          <Link to={`/tasks/${id}`} className="flex items-center gap-1 text-xs text-brand-blue bg-brand-blue-50 px-3 py-1.5 rounded-lg font-medium btn-press shrink-0">
            <FileText className="w-3.5 h-3.5" /> جزئیات وظیفه
          </Link>
        </div>
        <h1 className="font-bold text-sm leading-snug line-clamp-2"><InlineText text={task.title} /></h1>
        <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
          <span className={`text-[10px] px-2 py-0.5 rounded-full ${status.bg} ${status.text} font-medium flex items-center gap-1`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
          <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: priority.color + "15", color: priority.color }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
            {priority.label}
          </span>
          {task.assigned_to_name && (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <UserAvatar id={task.assigned_to_id} name={task.assigned_to_name} className="w-4 h-4 rounded-full bg-brand-orange/10 text-brand-orange text-[7px] font-bold" />
              {task.assigned_to_name}
            </span>
          )}
        </div>
      </div>

      {/* پیام‌ها */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 bg-muted/20">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <MessageSquare className="w-12 h-12 text-muted-foreground/20 mb-3" />
            <p className="text-sm text-muted-foreground">گفت‌وگویی برای این وظیفه ثبت نشده است.</p>
            <p className="text-xs text-muted-foreground/70 mt-1">اولین پیام را ارسال کنید.</p>
          </div>
        ) : (
          groupedMessages.map((item, i) => {
            if (item.type === "separator") {
              return (
                <div key={`sep-${i}`} className="flex items-center justify-center my-3">
                  <span className="text-[10px] text-muted-foreground bg-card text-card-foreground px-3 py-1 rounded-full border border-border/40">
                    {item.date}
                  </span>
                </div>
              );
            }
            const isOwn = item.user_id === user?.id;
            return (
              <div key={`msg-${i}`} className={`flex ${isOwn ? "justify-end" : "justify-start"} gap-2`}>
                {!isOwn && (
                  <UserAvatar id={item.user_id} name={item.user_name} className="w-7 h-7 rounded-full bg-brand-blue text-white text-[10px] font-bold mt-auto" />
                )}
                <div className="max-w-[75%]">
                  {!isOwn && <p className="text-[10px] font-medium text-muted-foreground mb-0.5 mr-1">{item.user_name}</p>}
                  {item.is_question && (
                    <div className={`flex items-center gap-1 text-[10px] font-bold mb-0.5 ${isOwn ? "justify-end" : "justify-start"}`}>
                      <HelpCircle className="w-3 h-3" />
                      <span>سؤال</span>
                    </div>
                  )}
                  <div className={`rounded-2xl px-3 py-2 text-sm break-words ${
                    isOwn
                      ? item.is_question ? "bg-brand-blue text-white rounded-bl-md" : "bg-brand-orange text-white rounded-bl-md"
                      : "bg-card border border-border/60 rounded-br-md"
                  }`}>
                    <p className="whitespace-pre-wrap leading-relaxed"><InlineText text={item.content} /></p>
                  </div>
                  <p className="text-[9px] text-muted-foreground mt-0.5 mr-1" dir="auto">
                    {formatPersianDateTime(item.created_at)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* کادر ورودی */}
      {canPost && (
      <div className="bg-card text-card-foreground border-t border-border/60 px-4 py-3 shrink-0">
        {isQuestion && (
          <div className="flex items-center gap-2 mb-2 bg-brand-blue/5 border border-brand-blue/20 rounded-xl px-3 py-2 fade-in">
            <HelpCircle className="w-4 h-4 text-brand-blue shrink-0" />
            <span className="text-xs text-brand-blue font-medium">حالت سؤال فعال — پیام شما با اولویت بالا و اعلان فوری برای مسئول ارسال می‌شود</span>
            <button onClick={() => setIsQuestion(false)} className="text-xs text-muted-foreground mr-auto btn-press">لغو</button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <button
            onClick={() => setIsQuestion(!isQuestion)}
            className={`rounded-2xl w-12 h-12 flex items-center justify-center btn-press shrink-0 transition-colors ${
              isQuestion ? "bg-brand-blue text-white" : "bg-muted text-muted-foreground"
            }`}
            style={{ minHeight: "44px", minWidth: "44px" }}
            title="سؤال بپرس"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          <CodeTextInput
            multiline
            submitOnEnter
            value={message}
            onChange={setMessage}
            onSubmit={() => handleSend()}
            placeholder={isQuestion ? "سؤال خود را از مسئول وظیفه بگویید یا بنویسید…" : "پیام را بگویید یا بنویسید…"}
            className="flex-1 min-w-0 block leading-5 bg-muted/40 rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30 max-h-32"
            style={{ minHeight: "44px" }}
          />
          <FieldVoiceButton value={message} onChange={setMessage} label="پیام گفتگو" />
          <button
            onClick={handleSend}
            disabled={!message.trim() || sending}
            className={`text-white rounded-2xl w-12 h-12 flex items-center justify-center btn-press disabled:opacity-40 shrink-0 ${
              isQuestion ? "bg-brand-blue hover:bg-brand-blue-light" : "bg-brand-orange hover:bg-brand-orange-dark"
            }`}
            style={{ minHeight: "44px", minWidth: "44px" }}
          >
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>
      )}
    </div>
  );
}