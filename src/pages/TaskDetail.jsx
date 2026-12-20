import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { startTask, pauseTask, resumeTask, finishTask, reportBlocker, addNote, changePriority, unblockTask } from "@/lib/taskActions";
import { logAudit, AUDIT_ACTIONS } from "@/lib/auditLog";
import PauseReasonModal from "@/components/PauseReasonModal";
import BlockerModal from "@/components/BlockerModal";
import NoteModal from "@/components/NoteModal";
import TaskTimeline from "@/components/TaskTimeline";
import TaskReactions from "@/components/TaskReactions";
import ReassignTaskModal from "@/components/ReassignTaskModal";
import TaskFormModal from "@/components/TaskFormModal";
import QuickWorkModal from "@/components/QuickWorkModal";
import QuickWorkSection from "@/components/QuickWorkSection";
import TaskStages from "@/components/TaskStages";
import VoicePlayer from "@/components/VoicePlayer";
import TaskCollaborators from "@/components/task-collaborators/TaskCollaborators";
import LiveWorkTime from "@/components/LiveWorkTime";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import FieldVoiceButton from "@/components/FieldVoiceButton";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Play, Pause, Check, AlertOctagon, MessageSquare, Flag, Clock, Calendar, Timer, History, ChevronRight, Trash2, Loader2, Eye, UserCheck, Pencil, CheckCheck, Zap, Mic } from "lucide-react";
import { getStatusConfig, getPriorityConfig, getDepartmentLabel, formatDuration, formatPersianDate, formatPersianDateTime, PRIORITIES } from "@/lib/constants";
import UserAvatar from "@/components/UserAvatar";
import InlineText from "@/components/InlineText";
import CodeTextInput from "@/components/CodeTextInput";
import AttachmentPanel from "@/components/attachments/Attachments";

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    if (location.key && location.key !== "default") {
      navigate(-1);
    } else {
      navigate("/tasks");
    }
  };
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showPause, setShowPause] = useState(false);
  const [showBlocker, setShowBlocker] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [showPriority, setShowPriority] = useState(false);
  const [showFinish, setShowFinish] = useState(false);
  const [showReassign, setShowReassign] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showQuickWork, setShowQuickWork] = useState(false);
  const [showStartConflict, setShowStartConflict] = useState(null);
  const seenRecordedRef = useRef(false);
  const [comment, setComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const { data: task, isLoading } = useQuery({
    queryKey: ["task", id],
    queryFn: () => base44.entities.Task.get(id),
    enabled: !!id,
    refetchInterval: 15000,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["task", id] });
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    queryClient.invalidateQueries({ queryKey: ["activeTask"] });
    queryClient.invalidateQueries({ queryKey: ["quickWorks", id] });
  };

  // ثبت یک‌باره وضعیت «دیده شد» وقتی مسئول (غیر از ایجادکننده) وظیفه را مشاهده می‌کند
  useEffect(() => {
    if (!task || !user || seenRecordedRef.current) return;
    const isTaskAssignee = task.assigned_to_id === user.id;
    const isTaskCreator = task.creator_id === user.id;
    if (!isTaskAssignee || isTaskCreator || task.seen_at) return;
    seenRecordedRef.current = true;
    const seenAt = new Date().toISOString();
    base44.entities.Task.update(task.id, { seen_at: seenAt, seen_by_name: user.full_name })
      .then(() => {
        if (task.creator_id) {
          return base44.entities.Notification.create({
            user_id: task.creator_id,
            title: "وظیفه دیده شد",
            message: `${user.full_name} وظیفه «${task.title}» را مشاهده کرد`,
            type: "info",
            task_id: task.id,
            link: `/tasks/${task.id}`,
          }).catch(() => {});
        }
      })
      .then(() => invalidate())
      .catch(() => { seenRecordedRef.current = false; });
  }, [task, user]);

  // به‌روزرسانی وضعیت خواندن پیام‌های وظیفه برای کاربر جاری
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

  if (isLoading) return (
    <div className="p-4">
      <div className="skeleton h-8 w-24 mb-4" />
      <div className="skeleton h-6 w-3/4 mb-3" />
      <div className="skeleton h-32 w-full rounded-2xl mb-4" />
      <div className="skeleton h-24 w-full rounded-2xl mb-4" />
    </div>
  );
  if (!task) return <div className="p-4 text-center text-muted-foreground">وظیفه یافت نشد</div>;

  const status = getStatusConfig(task.status);
  const priority = getPriorityConfig(task.personal_priority || task.priority);
  const isAssignee = task.assigned_to_id === user?.id;
  const isCreator = task.creator_id === user?.id;
  const canAct = isAssignee || user?.role === "manager" || user?.role === "super_admin" || user?.role === "admin";
  const isManager = user?.role === "manager" || user?.role === "super_admin" || user?.role === "admin";
  const canEdit = isCreator || isManager || isAssignee;

  const wrapAction = async (key, fn) => {
    setPendingAction(key);
    try { await fn(); invalidate(); } catch (e) { console.error(e); }
    setPendingAction(null);
  };

  const handleStart = async () => {
    // v6.5: concurrent work — other running tasks keep running.
    wrapAction("start", async () => {
      const started = await startTask(task.id, user);
      queryClient.setQueryData(["activeTask", user?.id], started);
    });
  };

  const handlePause = (reason) => { setShowPause(false); wrapAction("pause", () => pauseTask(task.id, reason, user)); };
  const handleResume = () => wrapAction("resume", () => resumeTask(task.id, user));
  const handleFinish = () => { setShowFinish(false); wrapAction("finish", () => finishTask(task.id, user)); };
  const handleBlocker = (notes) => wrapAction("blocker", () => reportBlocker(task.id, notes, user));
  const handleNote = (content) => addNote(task.id, content, user).then(invalidate);
  const handlePriority = (p) => { setShowPriority(false); wrapAction("priority", () => changePriority(task.id, p, user)); };
  const handleUnblock = () => wrapAction("unblock", () => unblockTask(task.id, user));

  const handleDelete = async () => {
    setConfirmDelete(false);
    await logAudit({
      user,
      action: AUDIT_ACTIONS.TASK_DELETED,
      entityType: "Task",
      entityId: task.id,
      entityName: task.title,
      details: `حذف وظیفه «${task.title}»`,
      severity: "warning",
      beforeState: { title: task.title, status: task.status, assigned_to_name: task.assigned_to_name || "" },
    });
    try {
      await base44.entities.ActivityLog.create({
        action: "task_deleted",
        task_id: task.id,
        task_title: task.title,
        user_id: user.id,
        user_name: user.full_name,
        details: "حذف وظیفه",
        department: task.department || "",
      });
    } catch (e) { /* non-critical */ }
    await base44.entities.Task.delete(task.id);
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    navigate("/tasks");
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    const text = comment.trim();
    const t = await base44.entities.Task.get(id);
    await base44.entities.Task.update(id, {
      comments: [...(t.comments || []), { user_id: user.id, user_name: user.full_name, content: text, created_at: new Date().toISOString() }]
    });
    setComment("");
    invalidate();
  };

  const handleAddReaction = async (emoji) => {
    const entry = {
      user_id: user.id,
      user_name: user.full_name,
      content: emoji,
      created_at: new Date().toISOString(),
      is_reaction: true,
    };
    queryClient.setQueryData(["task", id], (old) => (
      old ? { ...old, comments: [...(old.comments || []), entry] } : old
    ));
    const t = await base44.entities.Task.get(id);
    const comments = [...(t.comments || [])];
    const duplicate = comments.some((row) => row.is_reaction && row.user_id === user.id && row.content === emoji);
    if (!duplicate) comments.push(entry);
    await base44.entities.Task.update(id, { comments });
    invalidate();
  };

  const handleReassign = async (newAssignee) => {
    const beforeState = { assigned_to_id: task.assigned_to_id, assigned_to_name: task.assigned_to_name };
    await base44.entities.Task.update(id, {
      assigned_to_id: newAssignee.id,
      assigned_to_name: newAssignee.full_name,
      status_history: [...(task.status_history || []), { status: "task_reassigned", timestamp: new Date().toISOString(), user_id: user.id, user_name: user.full_name }],
    });
    await logAudit({
      user,
      action: AUDIT_ACTIONS.TASK_REASSIGNED,
      entityType: "Task",
      entityId: id,
      entityName: task.title,
      details: `ارجاع از «${task.assigned_to_name || "—"}» به «${newAssignee.full_name}»`,
      severity: "info",
      beforeState,
      afterState: { assigned_to_id: newAssignee.id, assigned_to_name: newAssignee.full_name },
    });
    try {
      await base44.entities.ActivityLog.create({
        action: "task_reassigned",
        task_id: id,
        task_title: task.title,
        user_id: user.id,
        user_name: user.full_name,
        details: `ارجاع به ${newAssignee.full_name}`,
        department: task.department || "",
      });
    } catch (e) { /* ignore */ }
    try {
      await base44.entities.Notification.create({
        user_id: newAssignee.id,
        title: "وظیفه جدید به شما ارجاع شد",
        message: `«${task.title}» توسط ${user.full_name} به شما ارجاع داده شد`,
        type: "assignment",
        task_id: id,
      });
    } catch (e) { /* ignore */ }
    setShowReassign(false);
    invalidate();
  };

  const handleAddReply = async (text, isQuick) => {
    const t = await base44.entities.Task.get(id);
    await base44.entities.Task.update(id, {
      comments: [...(t.comments || []), { user_id: user.id, user_name: user.full_name, content: text, created_at: new Date().toISOString(), is_quick_reply: isQuick }]
    });
    invalidate();
  };

  const isPending = (key) => pendingAction === key;

  return (
    <div className="p-4 pb-8">
      <div className="flex items-center justify-between mb-3">
        <button onClick={handleBack} className="flex items-center gap-1 text-sm text-muted-foreground btn-press">
          <ChevronRight className="w-4 h-4" /> بازگشت
        </button>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(`/tasks/${id}/discussion`)} className="flex items-center gap-1 text-xs text-brand-blue bg-brand-blue-50 btn-press px-2 py-1 rounded-lg">
            <MessageSquare className="w-3.5 h-3.5" /> گفت‌وگو
          </button>
          {(isCreator || isManager || isAssignee) && (
            <button onClick={() => setShowEdit(true)} className="flex items-center gap-1 text-xs text-brand-blue btn-press px-2 py-1">
              <Pencil className="w-3.5 h-3.5" /> ویرایش
            </button>
          )}
          {(isManager || isCreator || isAssignee) && (
            <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-1 text-xs text-error btn-press px-2 py-1">
              <Trash2 className="w-3.5 h-3.5" /> حذف
            </button>
          )}
        </div>
      </div>

      <div className="flex items-start justify-between gap-2 mb-3">
        <h1 className="text-lg font-bold leading-snug flex-1"><InlineText text={task.title} /></h1>
        <span className={`text-[11px] px-2.5 py-1 rounded-full ${status.bg} ${status.text} font-medium whitespace-nowrap shrink-0 flex items-center gap-1`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap mb-4">
        <span className="flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md" style={{ backgroundColor: priority.color + "15", color: priority.color }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
          {priority.label}
        </span>
        {task.department && <span className="text-[11px] bg-brand-blue-50 text-brand-blue px-2 py-1 rounded-md font-medium">{getDepartmentLabel(task.department)}</span>}
        {task.task_type && <span className="text-[11px] bg-muted text-muted-foreground px-2 py-1 rounded-md">{task.task_type}</span>}
      </div>

      {task.description && <p className="text-sm text-muted-foreground mb-4 leading-relaxed bg-muted/30 rounded-xl p-3 whitespace-pre-wrap"><InlineText text={task.description} /></p>}

      {task.voice_notes?.length > 0 && (
        <div className="mb-4">
          <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
            <Mic className="w-4 h-4 text-brand-orange" /> دستورالعمل صوتی
          </h3>
          <div className="space-y-2">
            {task.voice_notes.map((vn, i) => (
              <VoicePlayer
                key={i}
                src={vn.file_url}
                transcript={vn.transcript}
                senderName={task.creator_name}
                createdAt={vn.created_at}
              />
            ))}
          </div>
        </div>
      )}

      <TaskCollaborators task={task} user={user} canManage={true} />

      <AttachmentPanel parentType="task" parentId={task.id} className="mb-4" />

      <QuickWorkSection task={task} user={user} onChanged={invalidate} />

      {canAct && task.status !== "Done" && (
        <div className="grid grid-cols-4 gap-2 mb-4" style={{ gridAutoRows: "auto" }}>
          {(task.status === "To Do" || task.status === "Delayed") && (
            <button onClick={handleStart} disabled={isPending("start")} className="flex flex-col items-center gap-1 bg-green-50 text-green-600 rounded-xl py-3 btn-press border border-green-100 disabled:opacity-50">
              {isPending("start") ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
              <span className="text-[11px] font-medium">{isPending("start") ? "..." : "شروع"}</span>
            </button>
          )}
          {task.status === "In Progress" && (
            <button onClick={() => setShowPause(true)} disabled={isPending("pause")} className="flex flex-col items-center gap-1 bg-yellow-50 text-yellow-600 rounded-xl py-3 btn-press border border-yellow-100 disabled:opacity-50">
              {isPending("pause") ? <Loader2 className="w-5 h-5 animate-spin" /> : <Pause className="w-5 h-5" />}
              <span className="text-[11px] font-medium">{isPending("pause") ? "..." : "توقف"}</span>
            </button>
          )}
          {task.status === "In Progress" && (
            <button onClick={() => setShowQuickWork(true)} className="flex flex-col items-center gap-1 bg-amber-50 text-amber-600 rounded-xl py-3 btn-press border border-amber-100">
              <Zap className="w-5 h-5" /><span className="text-[11px] font-medium">کار کوتاه</span>
            </button>
          )}
          {task.status === "Paused" && (
            <button onClick={handleResume} disabled={isPending("resume")} className="flex flex-col items-center gap-1 bg-blue-50 text-blue-600 rounded-xl py-3 btn-press border border-blue-100 disabled:opacity-50">
              {isPending("resume") ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
              <span className="text-[11px] font-medium">{isPending("resume") ? "..." : "ادامه"}</span>
            </button>
          )}
          {(task.status === "In Progress" || task.status === "Paused") && (
            <button onClick={() => setShowFinish(true)} disabled={isPending("finish")} className="flex flex-col items-center gap-1 bg-brand-orange/10 text-brand-orange rounded-xl py-3 btn-press border border-brand-orange/20 disabled:opacity-50">
              {isPending("finish") ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
              <span className="text-[11px] font-medium">{isPending("finish") ? "..." : "پایان"}</span>
            </button>
          )}
          <button onClick={() => setShowNote(true)} className="flex flex-col items-center gap-1 bg-muted text-muted-foreground rounded-xl py-3 btn-press">
            <MessageSquare className="w-5 h-5" /><span className="text-[11px] font-medium">یادداشت</span>
          </button>
          <button onClick={() => setShowBlocker(true)} className="flex flex-col items-center gap-1 bg-red-50 text-red-600 rounded-xl py-3 btn-press border border-red-100">
            <AlertOctagon className="w-5 h-5" /><span className="text-[11px] font-medium">مسدودی</span>
          </button>
          <button onClick={() => setShowPriority(true)} className="flex flex-col items-center gap-1 bg-purple-50 text-purple-600 rounded-xl py-3 btn-press border border-purple-100">
            <Flag className="w-5 h-5" /><span className="text-[11px] font-medium">اولویت</span>
          </button>
          <button onClick={() => setShowReassign(true)} className="flex flex-col items-center gap-1 bg-brand-blue-50 text-brand-blue rounded-xl py-3 btn-press border border-brand-blue-100">
            <UserCheck className="w-5 h-5" /><span className="text-[11px] font-medium">ارجاع</span>
          </button>
          {canEdit && task.status !== "To Do" && (
            <button onClick={() => setShowEdit(true)} className="flex flex-col items-center gap-1 bg-brand-blue-50 text-brand-blue rounded-xl py-3 btn-press border border-brand-blue-100">
              <Pencil className="w-5 h-5" /><span className="text-[11px] font-medium">ویرایش</span>
            </button>
          )}
          {task.status === "Blocked" && (
            <button onClick={handleUnblock} disabled={isPending("unblock")} className="flex flex-col items-center gap-1 bg-green-50 text-green-600 rounded-xl py-3 btn-press border border-green-100 disabled:opacity-50">
              {isPending("unblock") ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
              <span className="text-[11px] font-medium">{isPending("unblock") ? "..." : "رفع"}</span>
            </button>
          )}
        </div>
      )}

      {task.status === "Done" && canEdit && (
        <div className="flex items-center gap-3 bg-success-soft border border-success/20 rounded-2xl p-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0">
            <CheckCheck className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">وظیفه تکمیل شده</p>
            <p className="text-[11px] text-muted-foreground leading-5">می‌توانید جزئیات را اصلاح کنید؛ وضعیت، زمان کار و تاریخچه دست نمی‌خورد.</p>
          </div>
          <button onClick={() => setShowEdit(true)} className="min-h-11 shrink-0 inline-flex items-center gap-1 px-3 rounded-xl bg-card text-brand-blue border border-brand-blue-100 text-xs font-semibold btn-press">
            <Pencil className="w-4 h-4" /> ویرایش
          </button>
        </div>
      )}

      {task.blocker_status && task.blocker_notes && (
        <div className="bg-error-soft border border-error/20 rounded-xl p-3 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <AlertOctagon className="w-4 h-4 text-error" />
            <span className="font-semibold text-sm text-error">مسدودی فعال</span>
          </div>
          <p className="text-xs text-error">{task.blocker_notes}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Clock className="w-3.5 h-3.5" /><span className="text-[11px]">زمان کار</span></div>
          <LiveWorkTime task={task} />
        </div>
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Timer className="w-3.5 h-3.5" /><span className="text-[11px]">زمان توقف</span></div>
          <p className="font-bold text-base">{formatDuration(task.pause_duration)}</p>
        </div>
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Pause className="w-3.5 h-3.5" /><span className="text-[11px]">تعداد توقف</span></div>
          <p className="font-bold text-base">{(task.pause_count || 0).toLocaleString("fa-IR")}</p>
        </div>
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Calendar className="w-3.5 h-3.5" /><span className="text-[11px]">ددلاین</span></div>
          <p className="font-bold text-sm">{task.deadline ? formatPersianDate(task.deadline) : "—"}</p>
        </div>
      </div>

      <TaskStages task={task} user={user} canEdit={canAct || isCreator} />

      {task.estimated_time > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>پیشرفت</span>
            <span>{formatDuration(task.actual_work_time)} / {formatDuration(task.estimated_time)}</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-brand-orange rounded-full transition-all" style={{ width: `${Math.min(100, task.progress || (task.estimated_time > 0 ? (task.actual_work_time / task.estimated_time) * 100 : 0))}%` }} />
          </div>
        </div>
      )}

      {(task.creator_id || task.assigned_to_id) && (
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 mb-4 shadow-sm space-y-2">
          {task.creator_name && (
            <div className="flex items-center gap-2.5">
              <UserAvatar id={task.creator_id} name={task.creator_name} className="w-8 h-8 rounded-full bg-brand-blue text-white text-xs font-bold" />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground">ایجادکننده</p>
                <p className="text-xs font-medium truncate">{task.creator_name}</p>
              </div>
            </div>
          )}
          {task.assigned_to_name && task.assigned_to_id !== task.creator_id && (
            <div className="flex items-center gap-2.5">
              <UserAvatar id={task.assigned_to_id} name={task.assigned_to_name} className="w-8 h-8 rounded-full bg-brand-orange text-white text-xs font-bold" />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground">مسئول</p>
                <p className="text-xs font-medium truncate">{task.assigned_to_name}</p>
              </div>
              {(isCreator || isManager) && task.seen_at && (
                <span className="flex items-center gap-1 text-[10px] text-info bg-info-soft px-2 py-1 rounded-full shrink-0">
                  <CheckCheck className="w-3 h-3" /> دیده شد
                </span>
              )}
            </div>
          )}
          {(isCreator || isManager) && task.seen_at && (
            <div className="flex justify-between text-[11px] pt-1 border-t border-border/40">
              <span className="text-muted-foreground">مشاهده توسط مسئول:</span>
              <span dir="auto">{formatPersianDateTime(task.seen_at)}</span>
            </div>
          )}
          {task.started_at && <div className="flex justify-between text-[11px] pt-1 border-t border-border/40"><span className="text-muted-foreground">شروع:</span><span dir="auto">{formatPersianDateTime(task.started_at)}</span></div>}
          {task.finished_at && <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">تکمیل:</span><span dir="auto">{formatPersianDateTime(task.finished_at)}</span></div>}
        </div>
      )}

      {user?.role !== "viewer" && (
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 mb-4 shadow-sm">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
            <Eye className="w-4 h-4 text-muted-foreground" /> واکنش و پاسخ کوتاه
          </h3>
          <TaskReactions task={task} onAddReaction={handleAddReaction} onAddReply={handleAddReply} />
        </div>
      )}

      {task.comments?.filter(c => !c.is_reaction && !c.is_quick_reply)?.length > 0 && (
        <div className="mb-4">
          <h3 className="font-bold text-sm mb-2 flex items-center gap-2"><MessageSquare className="w-4 h-4" /> یادداشت‌ها</h3>
          <div className="space-y-2">
            {task.comments.filter(c => !c.is_reaction && !c.is_quick_reply).map((c, i) => (
              <div key={i} className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium">{c.user_name}</span>
                  <span className="text-[10px] text-muted-foreground" dir="auto">{formatPersianDateTime(c.created_at)}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap"><InlineText text={c.content} /></p>
              </div>
            ))}
          </div>
        </div>
      )}

      {user?.role !== "viewer" && (
        <div className="mb-4">
          <div className="flex gap-2 items-start">
            <CodeTextInput multiline value={comment} onChange={setComment} placeholder="یادداشت را بگویید یا بنویسید…" ariaLabel="یادداشت" className="block min-w-0 min-h-[64px] max-h-48 rounded-xl flex-1 text-sm bg-card px-3 py-3 leading-6 shadow-inset focus-visible:ring-2 focus-visible:ring-ring/40" />
            <FieldVoiceButton value={comment} onChange={setComment} label="یادداشت وظیفه" />
            <Button onClick={handleComment} disabled={!comment.trim()} className="bg-brand-orange hover:bg-brand-orange-dark rounded-xl self-start min-h-11">ارسال</Button>
          </div>
        </div>
      )}

      {task.status_history?.length > 0 && (
        <div className="bg-card text-card-foreground rounded-xl border border-border/60 p-3 mb-4 shadow-sm">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><History className="w-4 h-4" /> تاریخچه</h3>
          <TaskTimeline statusHistory={task.status_history} />
        </div>
      )}

      <TaskFormModal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        editTask={task}
        onSaved={invalidate}
      />
      <ReassignTaskModal
        open={showReassign}
        onClose={() => setShowReassign(false)}
        onReassign={handleReassign}
        currentAssigneeId={task.assigned_to_id}
        taskTitle={task.title}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="حذف وظیفه"
        message={`«${task.title}» حذف شود؟ این کار برنمی‌گردد.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
      <PauseReasonModal open={showPause} onClose={() => setShowPause(false)} onSelect={handlePause} />
      <QuickWorkModal open={showQuickWork} onClose={() => setShowQuickWork(false)} task={task} user={user} onStarted={invalidate} />
      <BlockerModal open={showBlocker} onClose={() => setShowBlocker(false)} onSubmit={handleBlocker} taskTitle={task.title} />
      <NoteModal open={showNote} onClose={() => setShowNote(false)} onSubmit={handleNote} />

      {showPriority && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => setShowPriority(false)}>
          <div className="bg-card text-card-foreground rounded-2xl p-5 max-w-sm w-full slide-up" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold mb-3">تغییر اولویت</h3>
            <div className="space-y-2">
              {PRIORITIES.map(p => (
                <button key={p.value} onClick={() => handlePriority(p.value)} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted btn-press">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="text-sm font-medium">{p.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showFinish && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => setShowFinish(false)}>
          <div className="bg-card text-card-foreground rounded-2xl p-6 max-w-sm w-full slide-up" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-2">تکمیل وظیفه</h3>
            <p className="text-sm text-muted-foreground mb-6">آیا از تکمیل این وظیفه مطمئن هستید؟</p>
            <div className="flex gap-3">
              <button onClick={() => setShowFinish(false)} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium btn-press">انصراف</button>
              <button onClick={handleFinish} disabled={isPending("finish")} className="flex-1 py-3 rounded-xl bg-brand-orange text-white font-bold btn-press disabled:opacity-50">
                {isPending("finish") ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "تکمیل"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showStartConflict && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6" onClick={() => setShowStartConflict(null)}>
          <div className="bg-card text-card-foreground rounded-2xl p-6 max-w-sm w-full slide-up" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-2">شروع وظیفه جدید</h3>
            <p className="text-sm text-muted-foreground mb-6">شما در حال انجام «{showStartConflict.title}» هستید. ادامه می‌دهید؟</p>
            <div className="flex gap-3">
              <button onClick={() => setShowStartConflict(null)} className="flex-1 py-3 rounded-xl bg-muted text-muted-foreground font-medium btn-press">انصراف</button>
              <button onClick={async () => { await pauseTask(showStartConflict.id, "Urgent Interrupt", user); setShowStartConflict(null); await startTask(task.id, user); invalidate(); }} className="flex-1 py-3 rounded-xl bg-brand-orange text-white font-bold btn-press">شروع جدید</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}