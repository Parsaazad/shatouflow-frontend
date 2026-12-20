import React, { useState, useRef, useEffect } from "react";
import StructuredReport from "@/components/assistant/StructuredReport";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Loader2, Sparkles, Send, Mic, Square, AlertCircle, History, SquarePen } from "lucide-react";
import { formatTimer } from "@/lib/constants";
import { startTask, pauseTask, finishTask, addNote, reportBlocker, resumeTask, unblockTask, changePriority, queueTask, reassignTask } from "@/lib/taskActions";
import { useVoiceRecorder } from "@/lib/useVoiceRecorder";
import InlineTaskCard from "@/components/InlineTaskCard";
import MessageBubble from "@/components/assistant/MessageBubble";
import ChatHistoryDrawer from "@/components/assistant/ChatHistoryDrawer";
import BatchTaskCard from "@/components/assistant/BatchTaskCard";
import ReportCard from "@/components/assistant/ReportCard";
import TaskBatchCard from "@/components/assistant/TaskBatchCard";
import BrandInterestCard from "@/components/assistant/BrandInterestCard";
import { fetchUsers } from "@/lib/fetchUsers";
import { getWorkspaceProfile } from "@/lib/workspaceProfile";
import { queryClientInstance } from "@/lib/query-client";

const ASSISTANT_AGENT = "assistant";
const LOOKS_LIKE_LOOKUP = /خلاصه|نشان بده|بگو|چطور|گزارش|پیگیری|فهرست|تأخیر|وضعیت تیم|کارهای باز/;
const MUTATE_HINT = /ایجاد|بساز|ثبت کن|شروع کن|توقف|تکمیل کن|یادداشت|مسدود|ادامه|اولویت|محول|واگذار|صف/;
const READ_ONLY_ACTIONS = new Set(["none", "list_tasks", "list_delayed", "summarize_day", "log_unplanned"]);
const GENERIC_TITLE = /^(تسک|وظیفه)(\s+جدید)?$/;
const COMMAND_HINT = /تسک|وظیف|وظایف|گزارش|پیگیری|اکسل|ثبت|بساز|ایجاد|بفرست|ارسال|محول|واگذار|تعریف|بسپار|بخواه|باید|بده|بذار|بگذار|چه\s*کار|چیکار|چی\s*کار|بگو/;
const FULL_ACCESS = new Set(["admin", "super_admin"]);
const faNum = (n) => Number(n || 0).toLocaleString("fa-IR");

function extractQuotedTitle(text) {
  const named = (text || "").match(/(?:با عنوان|عنوان(?:ش)?)\s*[:«»"']+\s*([^»"']+)/);
  if (named?.[1]?.trim()) return named[1].trim();
  const quoted = (text || "").match(/[«"]([^»"]{2,})[»"]/);
  if (quoted?.[1]?.trim()) return quoted[1].trim();
  return "";
}

function normalizeTitle(value) {
  return (value || "").replace(/[«»"'“”]/g, "").replace(/\s+/g, " ").trim();
}

function findTaskByTitle(tasks, title, statuses) {
  const pool = statuses ? tasks.filter((t) => statuses.includes(t.status)) : tasks;
  const needle = normalizeTitle(title);
  if (!needle) return null;
  const exact = pool.find((t) => normalizeTitle(t.title) === needle);
  if (exact) return exact;
  return pool.find((t) => {
    const hay = normalizeTitle(t.title);
    return hay.includes(needle) || (needle.length >= 4 && hay && needle.includes(hay));
  }) || null;
}

const BATCH_HINT = /(?:به|برای)\s+\S+.*(?:بگو|بده|بسپار|بذار|ثبت|بساز|ایجاد|تعریف)|با\s+عنوان|وظیفه|تسک|(?:بگیره|بگیرد|بره|برود|بفرسته|بفرستد|بکنه|بکند|کنه|کند|بزنه|بزند)(?:\s|$|[،,.])/;
const BATCH_QUESTION = /چه\s*کار|چیکار|چی\s*کار|چه\s*کس|کیا|[؟?]|چند\s*(?:تا|نفر)|گزارش\s*(?:کار|روزانه)|چه\s*تسک|چه\s*وظیف/;

export default function Assistant() {
  const { user } = useAuth();
  const workspace = getWorkspaceProfile(user);
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const { recording, recordingTime, transcribing, error: voiceError, startRecording, stopAndTranscribe } = useVoiceRecorder();
  const messagesEndRef = useRef(null);

  const welcomeMsg = {
    role: "assistant",
    local: true,
    content: `${workspace.welcome}\n\n${workspace.homeLead}\n\nمیکروفون را بزنید و صحبت کنید؛ متن دقیق در همین گفتگو می‌آید.`,
  };

  useEffect(() => {
    const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
    base44.functions.invoke("employeeAuth", {
      action: "listAllEmployees",
      employee_id: session.employee_id || user?.id,
    }).then((res) => setUsers(res.data?.employees || [])).catch(() => fetchUsers(user?.id).then(setUsers));
    (async () => {
      try {
        const convs = await base44.entities.Conversation.filter(
          { user_id: user.id, agent_name: ASSISTANT_AGENT },
          "-updated_date",
          50
        );
        setConversations(convs);
        if (convs.length > 0) {
          await openConversation(convs[0]);
        }
      } catch {
        // start fresh
      }
      setInitializing(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrollBoxRef = useRef(null);
  const nearBottomRef = useRef(true);
  const lastCountRef = useRef(0);
  const [showJump, setShowJump] = useState(false);
  const scrollToLatest = (smooth = true) => {
    const el = scrollBoxRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };
  const onScrollBox = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    nearBottomRef.current = near;
    if (near) setShowJump(false);
  };
  useEffect(() => {
    const count = messages.length + (loading ? 1 : 0);
    if (count <= lastCountRef.current) { lastCountRef.current = count; return; }
    const first = lastCountRef.current === 0;
    lastCountRef.current = count;
    if (first || nearBottomRef.current) requestAnimationFrame(() => scrollToLatest(!first));
    else setShowJump(true);
  }, [messages, loading]);

  const openConversation = async (conv) => {
    setConversationId(conv.id);
    setHistoryOpen(false);
    const msgs = await base44.entities.Message.filter({ conversation_id: conv.id }, "created_date", 200);
    setMessages(msgs.filter((m) => m.card_status !== "dismissed"));
  };

  const newConversation = () => {
    setConversationId(null);
    setMessages([]);
    setHistoryOpen(false);
  };

  const ensureConversation = async (firstText) => {
    if (conversationId) return conversationId;
    const conv = await base44.entities.Conversation.create({
      user_id: user.id,
      agent_name: ASSISTANT_AGENT,
      title: firstText.slice(0, 60),
      last_message_preview: firstText.slice(0, 80),
      message_count: 0,
      last_message_at: new Date().toISOString(),
    });
    setConversationId(conv.id);
    setConversations((prev) => [conv, ...prev]);
    return conv.id;
  };

  const saveMessage = async (convId, data) => {
    return base44.entities.Message.create({ conversation_id: convId, user_id: user.id, ...data });
  };

  const touchConversation = async (convId, preview, addedCount) => {
    try {
      const conv = conversations.find((c) => c.id === convId);
      const updated = await base44.entities.Conversation.update(convId, {
        last_message_preview: (preview || "").slice(0, 80),
        message_count: (conv?.message_count || 0) + addedCount,
        last_message_at: new Date().toISOString(),
      });
      setConversations((prev) => [updated, ...prev.filter((c) => c.id !== convId)]);
    } catch {
      // non-critical
    }
  };

  const loadVisibleTasks = async () => {
    const role = user.role;
    if (role === "super_admin" || role === "admin") {
      return base44.entities.Task.list("-created_date", 300);
    }
    const parts = await Promise.all([
      base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 200),
      base44.entities.Task.filter({ creator_id: user.id }, "-created_date", 200),
      role === "manager" && user.department
        ? base44.entities.Task.filter({ department: user.department }, "-created_date", 200)
        : Promise.resolve([]),
    ]);
    const map = new Map();
    parts.flat().forEach((t) => { if (t?.id) map.set(t.id, t); });
    return [...map.values()];
  };

  const executeAction = async (action, params) => {
    try {
      const tasks = await loadVisibleTasks();
      const mine = tasks.filter((t) => t.assigned_to_id === user.id);
      const named = findTaskByTitle(tasks, params.title);
      const pick = (statuses, fallbackList) => named && (!statuses || statuses.includes(named.status))
        ? named
        : (fallbackList || mine).find((t) => !statuses || statuses.includes(t.status)) || null;

      const run = async (task, fn, ok, missing = "وظیفه‌ای با این نام پیدا نشد.") => {
        if (!task) return missing;
        await fn(task);
        queryClientInstance.invalidateQueries({ queryKey: ["tasks"] });
        queryClientInstance.invalidateQueries({ queryKey: ["activeTask"] });
        return ok(task);
      };

      if (action === "start_task") {
        return run(pick(["To Do", "Paused"]), (t) => startTask(t.id, user), (t) => `▶️ وظیفه «${t.title}» شروع شد.`, "وظیفه‌ای برای شروع پیدا نشد.");
      }
      if (action === "resume_task") {
        return run(pick(["Paused"]), (t) => resumeTask(t.id, user), (t) => `▶️ وظیفه «${t.title}» ادامه یافت.`, "وظیفه متوقف‌شده‌ای برای ادامه پیدا نشد.");
      }
      if (action === "pause_task") {
        return run(pick(["In Progress"]), (t) => pauseTask(t.id, params.reason || "Other", user), (t) => `⏸️ وظیفه «${t.title}» متوقف شد.`, "وظیفه فعالی برای توقف وجود ندارد.");
      }
      if (action === "finish_task") {
        return run(pick(["In Progress", "Paused"]), (t) => finishTask(t.id, user), (t) => `✅ وظیفه «${t.title}» تکمیل شد.`, "وظیفه فعالی برای تکمیل وجود ندارد.");
      }
      if (action === "add_note") {
        return run(named || pick(["In Progress"]) || mine[0], (t) => addNote(t.id, params.note || params.content || "", user), () => "📝 یادداشت ثبت شد.");
      }
      if (action === "report_blocker") {
        return run(named || pick(["In Progress"]) || mine[0], (t) => reportBlocker(t.id, params.note || params.description || "گزارش شده توسط دستیار", user), () => "🚫 مسدودی ثبت شد.");
      }
      if (action === "unblock_task") {
        return run(pick(["Blocked"]), (t) => unblockTask(t.id, user), (t) => `مسدودیت «${t.title}» برداشته شد.`, "وظیفه مسدودشده‌ای پیدا نشد.");
      }
      if (action === "change_priority") {
        const priority = params.priority || "High";
        return run(named || pick(["In Progress", "To Do", "Paused"]), (t) => changePriority(t.id, priority, user), (t) => `اولویت «${t.title}» به ${priority} تغییر کرد.`);
      }
      if (action === "queue_task") {
        return run(named || pick(["In Progress", "Paused", "Blocked"]), (t) => queueTask(t.id, user), (t) => `وظیفه «${t.title}» به صف انجام برگشت.`);
      }
      if (action === "reassign_task") {
        const assigneeId = params.assigned_to_id;
        if (!assigneeId) return "مسئول جدید مشخص نیست.";
        return run(named || mine[0], (t) => reassignTask(t.id, user, assigneeId), (t) => `وظیفه «${t.title}» محول شد.`);
      }
    } catch (e) {
      return `خطا در اجرای عملیات: ${e.message}`;
    }
    return null;
  };

  const planCommand = async (content) => {
    const res = await base44.functions.invoke("assistantCommand", { action: "plan", text: content }, { timeout: 60000 });
    const data = res.data || {};
    if (!res.ok || data.error || !data.intent || data.intent === "other") return null;
    if (data.intent === "create_tasks") {
      const items = data.items || [];
      const warnings = data.warnings || [];
      const text = items.length
        ? data.response
        : [data.response, ...warnings.map((w) => `⚠️ ${w}`)].filter(Boolean).join("\n\n");
      return { text, card: items.length ? { items, warnings } : null };
    }
    if (data.intent === "followups" || data.intent === "daily_report") {
      return { text: data.response || "گزارشی پیدا نشد.", report: data.card || null };
    }
    return null;
  };

  const handleSend = async (text, source = "text") => {
    const content = (text || input).trim();
    if (!content || loading) return;

    const clientRequestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const tempMsg = { role: "user", content, source, status: "sending", client_request_id: clientRequestId };
    setMessages(prev => [...prev, tempMsg]);
    setInput("");
    setLoading(true);

    let convId;
    try {
      convId = await ensureConversation(content);
      const savedUserMsg = await saveMessage(convId, { role: "user", content, source, msg_type: "text", client_request_id: clientRequestId });
      setMessages(prev => prev.map(m => (m.client_request_id === clientRequestId ? savedUserMsg : m)));
    } catch {
      setMessages(prev => prev.map(m => (m.client_request_id === clientRequestId ? { ...m, status: "failed" } : m)));
      setLoading(false);
      return;
    }

    try {
      if (FULL_ACCESS.has(user?.role)) {
        const pendingBatch = [...messages].reverse().find((m) => m.msg_type === "task_batch_card" && m.card_status === "pending");
        let understood = null;
        try {
          const uRes = await fetch("/api/v1/assistant/understand", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: content, confirmation_id: pendingBatch?.task_data?.confirmation_id || "" }),
          });
          understood = uRes.ok ? await uRes.json().catch(() => null) : null;
        } catch {
          understood = null;
        }
        if (understood && understood.kind === "result") {
          const outMsgs = [];
          const batch = understood.batch && (understood.batch.tasks || []).length ? understood.batch : null;
          const lead = [understood.text, batch ? batch.summary : ""].filter(Boolean).join("\n\n") || "متوجه نشدم؛ لطفاً دوباره بگویید.";
          const reports = Array.isArray(understood.reports) ? understood.reports.filter((r) => r && (r.sections || []).length + (r.summary ? 1 : 0) > 0) : [];
          if (reports.length) {
            const rest = [batch ? batch.summary : "", understood.brand ? understood.text : ""].filter(Boolean).join("\n\n");
            outMsgs.push(await saveMessage(convId, { role: "assistant", content: lead, msg_type: "structured_report", task_data: { reports } }));
            if (rest) outMsgs.push(await saveMessage(convId, { role: "assistant", content: rest, msg_type: "text" }));
          } else {
            outMsgs.push(await saveMessage(convId, { role: "assistant", content: lead, msg_type: "text" }));
          }
          if (batch) {
            outMsgs.push(await saveMessage(convId, { role: "assistant", content: "", msg_type: "task_batch_card", task_data: batch, card_status: "pending" }));
          }
          if (understood.brand) {
            outMsgs.push(await saveMessage(convId, { role: "assistant", content: "", msg_type: "brand_interest_card", task_data: understood.brand, card_status: "pending" }));
          }
          setMessages((prev) => {
            const base = batch && pendingBatch && batch.confirmation_id === pendingBatch.task_data?.confirmation_id
              ? prev.map((m) => (m === pendingBatch || (m.id && m.id === pendingBatch.id) ? { ...m, card_status: "replaced" } : m))
              : prev;
            return [...base, ...outMsgs];
          });
          await touchConversation(convId, lead, outMsgs.length);
          setLoading(false);
          return;
        }
      }
      if (FULL_ACCESS.has(user?.role) && BATCH_HINT.test(content) && !BATCH_QUESTION.test(content)) {
        const previewRes = await fetch("/api/v1/assistant/tasks/batch/preview", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: content }),
        });
        const preview = await previewRes.json().catch(() => ({}));
        if (previewRes.ok && preview.kind === "batch" && (preview.tasks || []).length) {
          const plannedMsgs = [await saveMessage(convId, { role: "assistant", content: preview.summary, msg_type: "text" })];
          plannedMsgs.push(await saveMessage(convId, { role: "assistant", content: "", msg_type: "task_batch_card", task_data: preview, card_status: "pending" }));
          setMessages((prev) => [...prev, ...plannedMsgs]);
          await touchConversation(convId, preview.summary, plannedMsgs.length);
          setLoading(false);
          return;
        }
      }
      if (FULL_ACCESS.has(user?.role) && COMMAND_HINT.test(content)) {
        const planned = await planCommand(content);
        if (planned) {
          const plannedMsgs = [await saveMessage(convId, { role: "assistant", content: planned.text, msg_type: "text" })];
          if (planned.card) {
            plannedMsgs.push(await saveMessage(convId, { role: "assistant", content: "", msg_type: "batch_task_card", task_data: planned.card, card_status: "pending" }));
          }
          if (planned.report) {
            plannedMsgs.push(await saveMessage(convId, { role: "assistant", content: "", msg_type: "report_card", task_data: planned.report, card_status: "ready" }));
          }
          setMessages(prev => [...prev, ...plannedMsgs]);
          await touchConversation(convId, planned.text, 1 + plannedMsgs.length);
          setLoading(false);
          return;
        }
      }

      const result = await base44.integrations.Core.InvokeLLM({
        include_work_context: true,
        prompt: `تو دستیار هوشمند کاری «شاتوفلو» هستی. به فارسی، کوتاه و دقیق پاسخ بده.

اطلاعات کاربر:
- نام: ${user.full_name}
- سمت: ${user.job_title || "نامشخص"}
- دپارتمان: ${user.department || "نامشخص"}
- فضای کاری: ${workspace.headline}

اعضای تیم برای ارجاع وظیفه:
${users.map((u) => "- " + u.full_name + " (شناسه: " + u.id + ")" + (u.department ? " - دپارتمان: " + u.department : "")).join("\n") || "—"}

<<<USER_MESSAGE>>>
${content}
<<<END_USER_MESSAGE>>>
پیام کاربر: "${content.replace(/"/g, "«")}"

فقط از وضعیت زنده سامانه که در ابتدای پیام آمده استفاده کن. اگر پیگیری یا وظیفه خالی است همان را بگو؛ پیشنهاد نکن آن را به‌عنوان وظیفه جدید بسازند مگر کاربر صریحاً ایجاد وظیفه خواسته باشد.
اگر کاربر درخواست عملیاتی کرد (ایجاد وظیفه، شروع، توقف، تکمیل، یادداشت، مسدودی، ادامه، اولویت، محول، صف)، action مناسب را انتخاب کن. برای create_task عنوان داخل گیومه را عیناً در action_params.title بگذار.`,
        response_json_schema: {
          type: "object",
          properties: {
            response: { type: "string", description: "پاسخ متنی به فارسی" },
            action: { type: "string", enum: ["create_task", "start_task", "pause_task", "finish_task", "resume_task", "unblock_task", "change_priority", "queue_task", "reassign_task", "list_tasks", "list_delayed", "add_note", "report_blocker", "summarize_day", "log_unplanned", "none"] },
            action_params: { type: "object", properties: {
              title: { type: "string" }, description: { type: "string" }, priority: { type: "string" },
              deadline: { type: "string" }, reason: { type: "string" }, note: { type: "string" },
              task_type: { type: "string" },
              assigned_to_id: { type: "string" },
              assigned_to_name: { type: "string" },
              department: { type: "string" },
              estimated_time: { type: "string" }
            } }
          },
          required: ["response", "action"]
        }
      });

      let responseText = result.response;
      let taskCardData = null;
      let action = result.action || "none";
      if (action === "create_task" && LOOKS_LIKE_LOOKUP.test(content) && !MUTATE_HINT.test(content)) {
        action = "none";
      }

      if (action === "create_task") {
        const params = result.action_params || {};
        let assignedToId = params.assigned_to_id || "";
        let assignedToName = params.assigned_to_name || "";
        if (!assignedToId && assignedToName && users.length > 0) {
          const matched = users.find(u => u.full_name.includes(assignedToName) || assignedToName.includes(u.full_name));
          if (matched) { assignedToId = matched.id; assignedToName = matched.full_name; }
        }
        const quotedTitle = extractQuotedTitle(content);
        const incomingTitle = (params.title || "").trim();
        const title = ((!incomingTitle || GENERIC_TITLE.test(incomingTitle)) && quotedTitle)
          ? quotedTitle
          : (incomingTitle || quotedTitle);
        taskCardData = {
          title,
          description: params.description || "",
          assigned_to_id: assignedToId,
          assigned_to_name: assignedToName,
          priority: params.priority || "Medium",
          task_type: params.task_type || "Unplanned Work",
          deadline: params.deadline || null,
          estimated_time: params.estimated_time ? parseFloat(params.estimated_time) * 60 : 0,
          department: params.department || user.department || "",
        };
        responseText = `${responseText}\n\n📋 خلاصه وظیفه را بررسی و تأیید کنید.`;
      } else if (action && !READ_ONLY_ACTIONS.has(action)) {
        const actionResult = await executeAction(action, result.action_params || {});
        if (actionResult) {
          responseText = `${responseText}\n\n${actionResult}`;
        }
      }

      const savedAssistantMsg = await saveMessage(convId, { role: "assistant", content: responseText, msg_type: "text" });
      const newMsgs = [savedAssistantMsg];
      if (taskCardData) {
        const cardMsg = await saveMessage(convId, { role: "assistant", content: "", msg_type: "task_card", task_data: taskCardData, card_status: "pending" });
        newMsgs.push(cardMsg);
      }
      setMessages(prev => [...prev, ...newMsgs]);
      await touchConversation(convId, responseText, 2 + newMsgs.length - 1);
    } catch (e) {
      const errText = "متأسفانه خطایی رخ داد. دوباره تلاش کنید.";
      try {
        const savedErr = await saveMessage(convId, { role: "assistant", content: errText, msg_type: "text" });
        setMessages(prev => [...prev, savedErr]);
      } catch {
        setMessages(prev => [...prev, { role: "assistant", content: errText, local: true }]);
      }
    }
    setLoading(false);
  };

  const handleCardConfirmed = async (msg, data) => {
    try {
      await base44.entities.Message.update(msg.id, { card_status: "confirmed" });
      const confirmMsg = await saveMessage(msg.conversation_id, { role: "assistant", content: `✅ وظیفه «${data.title}» با موفقیت ایجاد شد!`, msg_type: "text" });
      setMessages(prev => prev.map(m => (m.id === msg.id ? { ...m, card_status: "confirmed" } : m)).concat(confirmMsg));
      touchConversation(msg.conversation_id, `وظیفه «${data.title}» ایجاد شد`, 1);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: `✅ وظیفه «${data.title}» ایجاد شد.`, local: true }]);
    }
  };

  const handleBatchConfirmed = async (msg, result) => {
    const created = result?.created || [];
    const skipped = result?.skipped || [];
    const notified = result?.notified || [];
    let text;
    if (created.length) {
      const titles = [...new Set(created.map((t) => t.title))];
      const people = [...new Set(created.map((t) => t.assigned_to_name).filter(Boolean))];
      text = titles.length === 1
        ? `✅ «${titles[0]}» برای ${people.join("، ")} ثبت شد${notified.length ? " و اعلان رفت" : ""}.`
        : `✅ ${faNum(created.length)} وظیفه برای ${faNum(people.length)} نفر ثبت شد${notified.length ? " و اعلان رفت" : ""}.`;
      if (skipped.length) text += ` ${faNum(skipped.length)} مورد تکراری دوباره ساخته نشد.`;
    } else {
      text = "این وظایف همین الان ثبت شده بودند؛ مورد تکراری ساخته نشد.";
    }
    setMessages(prev => prev.map(m => (m.id === msg.id ? { ...m, card_status: "confirmed" } : m)));
    try {
      await base44.entities.Message.update(msg.id, { card_status: "confirmed" });
      const confirmMsg = await saveMessage(msg.conversation_id, { role: "assistant", content: text, msg_type: "text" });
      setMessages(prev => [...prev, confirmMsg]);
      touchConversation(msg.conversation_id, text, 1);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: text, local: true }]);
    }
  };

  const handleCardDismissed = async (msg) => {
    setMessages(prev => prev.filter(m => m.id !== msg.id));
    try {
      await base44.entities.Message.update(msg.id, { card_status: "dismissed" });
    } catch {
      // non-critical
    }
  };

  const handleVoiceToggle = async () => {
    if (transcribing) return;
    if (recording) {
      try {
        const transcript = await stopAndTranscribe();
        if (transcript) await handleSend(transcript, "voice");
      } catch (e) {
        setMessages(prev => [...prev, { role: "assistant", content: "خطا در تبدیل صوت به متن. دوباره تلاش کنید.", local: true }]);
      }
    } else {
      try { await startRecording(); } catch { /* error set in hook */ }
    }
  };

  const visibleMessages = messages.length === 0 ? [welcomeMsg] : messages;

  return (
    <div className="flex flex-col assistant-height overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 chrome-glass-light pt-safe">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-brand-orange/10 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-brand-orange" />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-semibold block truncate">دستیار هوشمند</span>
            <span className="text-[10px] text-emerald-500 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> آنلاین
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={newConversation} className="w-11 h-11 rounded-xl flex items-center justify-center hover:bg-muted active:scale-95 transition-all" aria-label="گفتگوی جدید">
            <SquarePen className="w-[18px] h-[18px] text-muted-foreground" />
          </button>
          <button onClick={() => setHistoryOpen(true)} className="w-11 h-11 rounded-xl flex items-center justify-center hover:bg-muted active:scale-95 transition-all" aria-label="تاریخچه گفتگوها">
            <History className="w-[18px] h-[18px] text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-h-0 flex flex-col">
      <div ref={scrollBoxRef} onScroll={onScrollBox} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3 sm:p-4 space-y-3 sm:space-y-4">
        {initializing ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          visibleMessages.map((msg, i) => {
            if (msg.msg_type === "task_card") {
              if (msg.card_status !== "pending") return null;
              return (
                <div key={msg.id || i} className="flex justify-end msg-appear min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center text-white shrink-0 ml-2 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="w-full max-w-[calc(100%-2.75rem)] sm:max-w-md min-w-0">
                    <InlineTaskCard
                      initialData={msg.task_data}
                      users={users}
                      currentUser={user}
                      onConfirmed={(data) => handleCardConfirmed(msg, data)}
                      onDismiss={() => handleCardDismissed(msg)}
                    />
                  </div>
                </div>
              );
            }
            if (msg.msg_type === "task_batch_card") {
              if (msg.card_status !== "pending") return null;
              return (
                <div key={msg.id || i} className="flex min-w-0 justify-end msg-appear">
                  <div className="ml-2 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-orange text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="w-full min-w-0 max-w-[calc(100%-2.75rem)] sm:max-w-md">
                    <TaskBatchCard
                      data={msg.task_data}
                      users={users}
                      onDismiss={() => handleCardDismissed(msg)}
                    />
                  </div>
                </div>
              );
            }
            if (msg.msg_type === "brand_interest_card") {
              return (
                <div key={msg.id || i} className="flex justify-end msg-appear min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center text-white shrink-0 ml-2 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="w-full max-w-[calc(100%-2.75rem)] sm:max-w-md min-w-0">
                    <BrandInterestCard data={msg.task_data} />
                  </div>
                </div>
              );
            }
            if (msg.msg_type === "structured_report" && msg.task_data?.reports?.length) {
              return (
                <div key={msg.id || i} className="flex justify-end msg-appear min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center text-white shrink-0 ml-2 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="w-full max-w-[calc(100%-2.75rem)] sm:max-w-xl min-w-0 space-y-2">
                    {msg.task_data.reports.map((r, k) => <StructuredReport key={k} report={r} />)}
                  </div>
                </div>
              );
            }
            if (msg.msg_type === "report_card") {
              return (
                <div key={msg.id || i} className="flex justify-end msg-appear min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center text-white shrink-0 ml-2 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="w-full max-w-[calc(100%-2.75rem)] sm:max-w-md min-w-0">
                    <ReportCard data={msg.task_data} />
                  </div>
                </div>
              );
            }
            if (msg.msg_type === "batch_task_card") {
              if (msg.card_status !== "pending") return null;
              return (
                <div key={msg.id || i} className="flex justify-end msg-appear min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center text-white shrink-0 ml-2 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="w-full max-w-[calc(100%-2.75rem)] sm:max-w-md min-w-0">
                    <BatchTaskCard
                      data={msg.task_data}
                      users={users}
                      onConfirmed={(result) => handleBatchConfirmed(msg, result)}
                      onDismiss={() => handleCardDismissed(msg)}
                    />
                  </div>
                </div>
              );
            }
            return <MessageBubble key={msg.id || i} msg={msg} />;
          })
        )}
        {loading && (
          <div className="flex justify-end msg-appear">
            <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center text-white shrink-0 ml-2">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="bg-muted rounded-2xl rounded-ee-md px-4 py-3 shadow-soft border border-border/40">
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
        <button type="button" onClick={() => { setShowJump(false); scrollToLatest(); }} className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 rounded-full bg-brand-orange text-white text-xs px-3 py-1.5 shadow-soft">↓ پیام‌های جدید</button>
      )}
      </div>

      <div className="px-3 sm:px-4 pt-2 bg-background">
        <div className="flex items-center gap-1.5 sm:gap-2 pb-2 overflow-x-auto scrollbar-hide max-w-full">
          {workspace.quickActions.map((qa, i) => (
            <button key={qa.label} onClick={() => handleSend(qa.prompt)} className="flex items-center gap-1.5 bg-muted hover:bg-muted/80 text-[11px] sm:text-xs font-medium px-3 py-2 rounded-2xl whitespace-nowrap shrink-0 btn-press min-h-11 transition-all duration-apple ease-apple">
              <qa.icon className="w-3.5 h-3.5" /> {qa.label}
            </button>
          ))}
        </div>
      </div>

      <div className="chrome-glass-light px-3 sm:px-4 pt-3 pb-safe">
        {recording && (
          <div className="flex items-center justify-center gap-2 mb-2 text-red-500">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 timer-pulse" />
            <span className="text-sm font-medium">در حال ضبط صدا</span>
            <span className="font-mono text-sm">{formatTimer(recordingTime)}</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <button
            onClick={handleVoiceToggle}
            className={`w-11 h-11 rounded-xl flex items-center justify-center btn-press shrink-0 transition-all active:scale-95 ${recording ? "bg-destructive text-white timer-pulse" : "bg-primary/15 text-primary"}`}
            aria-label={recording ? "توقف ضبط" : "ضبط صدا"}
          >
            {transcribing ? <Loader2 className="w-5 h-5 animate-spin" /> : recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder={recording ? "در حال ضبط..." : transcribing ? "در حال تبدیل صوت..." : "پیام خود را بنویسید..."}
            disabled={recording || transcribing}
            className="flex-1 min-w-0 bg-muted/50 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-orange/30 disabled:opacity-50"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || loading || recording}
            className="w-11 h-11 rounded-xl bg-brand-orange text-white flex items-center justify-center btn-press shrink-0 disabled:opacity-40 transition-all active:scale-95"
            aria-label="ارسال پیام"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
        {voiceError ? (
          <p className="text-[10px] text-error text-center mt-1.5 flex items-center justify-center gap-1">
            <AlertCircle className="w-3 h-3" /> {voiceError}
          </p>
        ) : (
          <p className="text-[10px] text-muted-foreground text-center mt-1.5">
            {recording ? "برای توقف و ارسال، دکمه را بزنید" : transcribing ? "در حال پردازش صوت..." : "برای ضبط صوتی، دکمه میکروفون را بزنید"}
          </p>
        )}
      </div>

      <ChatHistoryDrawer
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        conversations={conversations}
        activeId={conversationId}
        onSelect={openConversation}
        onNewChat={newConversation}
      />
    </div>
  );
}