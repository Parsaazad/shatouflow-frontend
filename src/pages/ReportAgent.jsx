import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import { ArrowRight, Send, Loader2, FileText, Download, Sparkles, Plus, AlertCircle, X, Mic, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { faText } from "@/lib/faText";
import StructuredReport from "@/components/assistant/StructuredReport";
import TeamReportRenderer from "@/components/report-agent/TeamReportRenderer";
import CustomerReportCard from "@/components/crm/CustomerReportCard";
import ReportViewer from "@/components/reports/ReportViewer";
import { useVoiceRecorder } from "@/lib/useVoiceRecorder";
import { installGlobalErrorHandlers, logCompatibilityError } from "@/lib/browserCompat";

// Robustly extract team report data from tool_call results
function extractCustomerReport(tc) {
  if (!tc || tc.name !== "getCustomerFollowUpReport") return null;
  let r = tc.results;
  if (typeof r === "string") {
    try { r = JSON.parse(r); } catch { return null; }
  }
  if (r?.customer && r?.summary) return r;
  if (r?.data?.customer) return r.data;
  return null;
}

function extractHtmlReport(tc) {
  if (!tc || tc.name !== "generateHtmlReport") return null;
  let r = tc.results;
  if (typeof r === "string") {
    try { r = JSON.parse(r); } catch { return null; }
  }
  return r?.html || r?.file_url ? r : (r?.data || null);
}

function extractTeamReport(tc) {
  if (!tc) return null;
  if (tc.name !== "getTeamActivityReport") return null;
  let r = tc.results;
  if (typeof r === "string") {
    try { r = JSON.parse(r); } catch { return null; }
  }
  if (!r) return null;
  if (r.members && Array.isArray(r.members)) return r;
  if (r.data?.members) return r.data;
  if (r.output?.members) return r.output;
  if (r.result?.members) return r.result;
  return null;
}

export default function ReportAgent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [viewer, setViewer] = useState(null);
  const messagesEndRef = useRef(null);
  const chatRef = useRef(null);
  const { recording, recordingTime, transcribing, error: voiceError, startRecording, stopAndTranscribe } = useVoiceRecorder();

  useEffect(() => {
    if (!hasPermission(user, PERMISSIONS.REPORT_GENERATE)) return;
    loadConversations();
  }, [user]);

  useEffect(() => {
    if (!activeConvId) return;
    const unsubscribe = base44.agents.subscribeToConversation(activeConvId, (data) => {
      setMessages(data.messages || []);
    });
    return () => unsubscribe();
  }, [activeConvId]);

  const scrollBoxRef = useRef(null);
  const nearBottomRef = useRef(true);
  const lastCountRef = useRef(-1);
  const [showJump, setShowJump] = useState(false);
  const scrollToLatest = (smooth = true) => {
    const el = scrollBoxRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };
  const onScrollBox = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (nearBottomRef.current) setShowJump(false);
  };
  useEffect(() => { lastCountRef.current = -1; nearBottomRef.current = true; setShowJump(false); }, [activeConvId]);
  // Scroll only when a NEW message arrives (not on every streamed/re-rendered update) and only if the user is at the bottom.
  useEffect(() => {
    const count = messages.length + (loading ? 1 : 0);
    const prev = lastCountRef.current;
    lastCountRef.current = count;
    if (count <= prev || count === 0) return;
    const lastIsMine = messages[messages.length - 1]?.role === "user";
    if (prev <= 0 || nearBottomRef.current || lastIsMine) requestAnimationFrame(() => scrollToLatest(prev > 0));
    else setShowJump(true);
  }, [messages, loading]);

  useEffect(() => {
    const cleanup = installGlobalErrorHandlers("/report-agent");
    return cleanup;
  }, []);

  // Dynamically calculate chat height — accounts for Layout header, variable TimerBar,
  // and BottomNav. More reliable than fixed CSS calc across Safari/Edge/Firefox/mobile.
  useEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    const updateHeight = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.visualViewport?.height || window.innerHeight;
      const bottomNavHeight = 60;
      const available = vh - rect.top - bottomNavHeight;
      if (available > 250) el.style.height = `${available}px`;
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);

    if (window.visualViewport) window.visualViewport.addEventListener("resize", updateHeight);
    // Re-check after TimerBar may appear/disappear (active task query resolves)
    const t1 = setTimeout(updateHeight, 300);
    const t2 = setTimeout(updateHeight, 1000);
    return () => {
      window.removeEventListener("resize", updateHeight);

      if (window.visualViewport) window.visualViewport.removeEventListener("resize", updateHeight);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const loadConversations = async () => {
    try {
      const list = await base44.agents.listConversations({ agent_name: "report_agent" });
      setConversations(list || []);
      if (list?.length > 0 && !activeConvId) {
        setActiveConvId(list[0].id);
      }
    } catch (e) {
      logCompatibilityError({ error: e, route: "/report-agent", component_name: "ReportAgent", feature_name: "loadConversations" });
    }
  };

  const startNewConversation = async () => {
    setCreating(true);
    try {
      const conv = await base44.agents.createConversation({
        agent_name: "report_agent",
        metadata: { name: "گزارش جدید", description: "گفتگوی گزارش‌گیری", employee_id: user?.id, employee_name: user?.full_name },
      });
      setConversations([conv, ...conversations]);
      setActiveConvId(conv.id);
      setMessages(conv.messages || []);
      return conv;
    } catch (e) {
      logCompatibilityError({ error: e, route: "/report-agent", component_name: "ReportAgent", feature_name: "startNewConversation" });
    }
    setCreating(false);
    return null;
  };

  const sendMessage = async (overrideText) => {
    const raw = typeof overrideText === "string" ? overrideText : input;
    const text = (raw || "").trim();
    if (!text || loading) return;
    setSendError(null);
    let conv = conversations.find(c => c.id === activeConvId);
    if (!conv) {
      conv = await startNewConversation();
    }
    if (!conv) {
      setSendError({ text, message: "ایجاد گفتگو ناموفق بود. دوباره تلاش کنید." });
      return;
    }
    if (typeof overrideText !== "string") setInput("");
    setLoading(true);
    try {
      const ctx = `[system_context: employee_id="${user?.id}", employee_name="${user?.full_name}", employee_email="${user?.email}", role="${user?.role}"]\n\n`;
      await base44.agents.addMessage(conv, { role: "user", content: ctx + text });
    } catch (e) {
      logCompatibilityError({ error: e, route: "/report-agent", component_name: "ReportAgent", feature_name: "sendMessage", api_endpoint: "agents.addMessage" });
      setSendError({ text, message: "ارسال پیام ناموفق بود. اتصال اینترنت یا نشست خود را بررسی کنید." });
    }
    setLoading(false);
  };

  if (!hasPermission(user, PERMISSIONS.REPORT_GENERATE)) {
    return (
      <div className="p-8 text-center">
        <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-40" />
        <p className="text-sm text-muted-foreground">شما دسترسی به دستیار گزارش‌گیری ندارید</p>
        <button onClick={() => navigate("/")} className="mt-4 text-sm text-brand-orange font-medium">بازگشت به خانه</button>
      </div>
    );
  }

  return (
    <div ref={chatRef} className="flex assistant-height overflow-hidden">
      {/* Conversation list */}
      <div className="w-64 border-l border-border bg-muted/30 hidden md:block overflow-y-auto shrink-0">
        <div className="p-3">
          <button
            onClick={startNewConversation}
            disabled={creating}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-medium btn-press disabled:opacity-50"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            گفتگوی جدید
          </button>
        </div>
        <div className="px-2">
          {conversations.map(c => (
            <button
              key={c.id}
              onClick={() => { setActiveConvId(c.id); setMessages(c.messages || []); }}
              className={`w-full text-right px-3 py-2.5 rounded-xl text-sm mb-1 btn-press transition-colors ${activeConvId === c.id ? "bg-card shadow-sm font-medium" : "hover:bg-muted/50 text-muted-foreground"}`}
            >
              <p className="truncate">{c.metadata?.name || "گفتگو"}</p>
            </button>
          ))}
          {conversations.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">گفتگویی وجود ندارد</p>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex items-center gap-1.5 md:gap-2 px-2 py-1 md:p-3 h-11 md:h-auto shrink-0 flex-nowrap overflow-hidden chrome-glass-light">
          <button onClick={() => navigate("/")} className="w-9 h-9 md:w-11 md:h-11 rounded-xl flex items-center justify-center hover:bg-muted active:scale-95 transition-all text-muted-foreground shrink-0" aria-label="بازگشت">
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-[13px] md:text-sm flex items-center gap-1.5 md:gap-2 truncate whitespace-nowrap leading-none md:leading-normal">
              <Sparkles className="w-4 h-4 text-brand-orange shrink-0" /> <span className="truncate">دستیار گزارش‌گیری</span>
            </h1>
            <p className="hidden md:block text-[11px] text-muted-foreground truncate">گزارش تیم یا پرونده پزشک و کلینیک</p>
          </div>
          <button
            onClick={startNewConversation}
            disabled={creating}
            className="md:hidden w-9 h-9 rounded-xl flex items-center justify-center bg-brand-orange/10 text-brand-orange active:scale-95 transition-all disabled:opacity-50 shrink-0"
            aria-label="گفتگوی جدید"
          >
            {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
          </button>
        </div>

        <div className="relative flex-1 min-h-0 flex flex-col">
        <div ref={scrollBoxRef} onScroll={onScrollBox} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3 sm:p-4 space-y-3 sm:space-y-4 bg-gradient-to-b from-brand-blue/5 via-transparent to-brand-orange/5">
          {messages.length === 0 && (
            <div className="text-center py-8 sm:py-12 msg-appear">
              <Sparkles className="w-12 h-12 mx-auto mb-3 text-brand-orange/40" />
              <p className="text-sm font-medium mb-1">دستیار گزارش‌گیری آماده است</p>
              <p className="text-xs text-muted-foreground mb-4">از عملکرد تیم بپرسید. برای پرونده فروش بنویسید: گزارش کلینیک + نام، یا گزارش پزشک + نام.</p>
              <div className="flex flex-col gap-2 max-w-sm mx-auto px-2">
                {[
                  "کی تو هفت روز گذشته از همه کمتر کار کرده؟",
                  "پیگیری‌های این هفته نسبت به هفته قبل",
                  "کی بیشترین کار عقب‌افتاده رو داره؟",
                  "گزارش HTML پیگیری مشتریان و تسک‌های انجام‌شده",
                  "امروز تیم چه کارهایی انجام داده؟",
                  "گزارش پزشک یا کلینیک را بساز",
                  "گزارش HTML عملکرد این هفته را تولید کن",
                ].map(s => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="px-4 py-2.5 rounded-xl bg-muted/50 hover:bg-muted text-sm text-right btn-press transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => {
            const teamReportData = msg.role === "assistant" && msg.tool_calls?.length > 0
              ? msg.tool_calls.map(extractTeamReport).find(Boolean)
              : null;
            const customerReport = msg.role === "assistant" && msg.tool_calls?.length > 0
              ? msg.tool_calls.map(extractCustomerReport).find(Boolean) || msg.tool_calls.find((tc) => tc?.name === "structuredReport")
              : null;
            return (
            <div key={i} className={`flex min-w-0 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`${teamReportData || customerReport ? "w-full" : "max-w-[85%]"} min-w-0 rounded-2xl px-3 sm:px-4 py-2.5 ${msg.role === "user" ? "bg-primary text-primary-foreground" : teamReportData || customerReport ? "bg-transparent p-0" : "bg-card border border-border"} overflow-hidden`}>
                {msg.content && !(msg.role === "assistant" && msg.tool_calls?.some((tc) => tc?.name === "structuredReport")) && (
                  msg.role === "user"
                    ? <p className="text-sm whitespace-pre-wrap break-words">{(msg.content || '').replace(/^\[system_context:[^\]]*\]\n\n/, '')}</p>
                    : <ReactMarkdown className="text-sm prose prose-sm max-w-none break-words dark:prose-invert [&_pre]:overflow-x-auto [&_pre]:max-w-full [&_code]:break-all [&_a]:break-all">{faText(msg.content)}</ReactMarkdown>
                )}
                {msg.tool_calls?.map((tc, idx) => {
                  if (tc?.name === "structuredReport") {
                    const reps = (typeof tc.results === "string" ? (() => { try { return JSON.parse(tc.results); } catch { return {}; } })() : tc.results)?.reports || [];
                    return <div key={idx} className="mt-2 space-y-2">{reps.map((r, k) => <StructuredReport key={k} report={r} />)}</div>;
                  }
                  const reportData = extractTeamReport(tc);
                  if (reportData) {
                    return <TeamReportRenderer key={idx} data={reportData} />;
                  }
                  const crmData = extractCustomerReport(tc);
                  if (crmData) {
                    return <CustomerReportCard key={idx} data={crmData} />;
                  }
                  const htmlData = extractHtmlReport(tc);
                  if (htmlData) {
                    return (
                      <button
                        key={`html-${idx}`}
                        type="button"
                        onClick={() => setViewer({ html: htmlData.html, fileUrl: htmlData.file_url, title: htmlData.report?.title || "گزارش HTML" })}
                        className="mt-2 w-full min-h-11 rounded-xl neu-raised px-3 text-sm font-medium inline-flex items-center justify-center gap-2 btn-press"
                      >
                        <Download className="w-4 h-4" /> مشاهده و دانلود گزارش HTML
                      </button>
                    );
                  }
                  return (
                    <div key={idx} className="mt-2 text-xs">
                      {tc.display_projection?.hide_details && tc.display_projection?.details_redacted ? (
                        <span className="text-muted-foreground">{tc.display_projection.active_label || tc.display_projection.label || tc.name}</span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })}

          {loading && (
            <div className="flex justify-start msg-appear">
              <div className="bg-card border border-border rounded-2xl px-4 py-3 shadow-sm">
                <div className="flex gap-1.5 items-center">
                  <div className="w-2 h-2 rounded-full bg-muted-foreground/40 typing-dot" style={{ animationDelay: "0ms" }} />
                  <div className="w-2 h-2 rounded-full bg-muted-foreground/40 typing-dot" style={{ animationDelay: "200ms" }} />
                  <div className="w-2 h-2 rounded-full bg-muted-foreground/40 typing-dot" style={{ animationDelay: "400ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        {showJump && (
          <button type="button" onClick={() => { setShowJump(false); scrollToLatest(); }} className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 rounded-full bg-brand-orange text-white text-xs px-3 py-1.5 shadow-lg">↓ پیام جدید</button>
        )}
        </div>

        <div className="relative z-[45] px-2 sm:px-3 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] sm:pb-3 border-t bg-card">
          {sendError && (
            <div className="flex items-center gap-2 py-2 fade-in">
              <AlertCircle className="w-4 h-4 text-error shrink-0" />
              <p className="text-xs text-error flex-1 min-w-0">{sendError.message}</p>
              <button onClick={() => sendMessage(sendError.text)} className="text-xs px-3 py-1.5 rounded-lg bg-error text-white font-medium btn-press shrink-0 touch-target">
                تلاش مجدد
              </button>
              <button onClick={() => setSendError(null)} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted shrink-0" aria-label="بستن">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <div className="flex gap-2 pt-2 sm:pt-3">
            <button
              type="button"
              onClick={async () => {
                if (transcribing || loading) return;
                if (recording) {
                  const transcript = await stopAndTranscribe();
                  if (transcript) sendMessage(transcript);
                  return;
                }
                startRecording();
              }}
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 btn-press ${recording ? "bg-error text-white" : "neu-raised text-foreground"}`}
              aria-label={recording ? "توقف ضبط" : "ضبط صدا"}
            >
              {transcribing ? <Loader2 className="w-5 h-5 animate-spin" /> : recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder={recording ? "در حال ضبط..." : transcribing ? "در حال تبدیل صوت..." : "مثلاً: گزارش کلینیک نور"}
              disabled={recording || transcribing}
              className="flex-1 min-w-0 bg-muted/50 rounded-xl px-3 sm:px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-brand-orange/30"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-brand-orange text-white flex items-center justify-center btn-press disabled:opacity-50 shrink-0"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
          {(voiceError || recording || transcribing) && (
            <p className="text-[11px] text-muted-foreground pt-1">
              {voiceError || (recording ? "برای توقف و ارسال، دکمه میکروفون را بزنید" : "در حال تبدیل گفتار به متن...")}
            </p>
          )}
        </div>
      </div>
      {viewer && (
        <ReportViewer
          html={viewer.html}
          fileUrl={viewer.fileUrl}
          title={viewer.title}
          downloadName="shatouflow-provider-report.html"
          onClose={() => setViewer(null)}
        />
      )}
    </div>
  );
}