import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import TaskFormModal from "@/components/TaskFormModal";
import { getStatusConfig } from "@/lib/constants";
import { buildMonthGrid, formatPersianMonthYear, getTodayPersian, getPersianDateParts, PERSIAN_MONTHS, PERSIAN_WEEKDAYS_FULL } from "@/lib/persianCalendar";
import { officialHolidayName, isIranWeekend } from "@/lib/iranHolidays";
import { ChevronRight, ChevronLeft, Calendar as CalendarIcon, Loader2, Plus, FolderPlus, ClipboardList, RefreshCw, PlusCircle, Pencil, CheckCircle2, Users, FileText } from "lucide-react";
import CalendarDayReport, { cheapPreview } from "@/components/daily-work/CalendarDayReport";
import WorkReportBody from "@/components/daily-work/WorkReportBody";
import AddWorkReportModal from "@/components/daily-work/AddWorkReportModal";
import InlineText from "@/components/InlineText";

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const HOVER_BG = "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted";
const EMPTY_TASKS = [];

function faNum(n) {
  return String(n).replace(/\d/g, (d) => FA_DIGITS[d]);
}

function civilDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function dateKey(date) {
  return date.toDateString();
}

function civilFromValue(value) {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return civilDate(parsed);
}

function weekdayFa(date) {
  return PERSIAN_WEEKDAYS_FULL[(date.getDay() + 1) % 7];
}

function useWideCalendar() {
  const [wide, setWide] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => setWide(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return wide;
}

const DayTaskRow = React.memo(function DayTaskRow({ task }) {
  const navigate = useNavigate();
  const status = getStatusConfig(task.status);
  return (
    <button
      type="button"
      onClick={() => navigate(`/tasks/${task.id}`)}
      className={`w-full text-right rounded-xl bg-muted px-3 py-3 min-h-11 touch-manipulation select-none ${HOVER_BG}`}
    >
      <span className="block text-sm font-medium leading-6 line-clamp-2">{task.title}</span>
      <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
        {status.label}
      </span>
    </button>
  );
});

// v6.7: tasks completed on a day (Tehran-local), incl. ones the user collaborated on.
const DONE_PREVIEW = 5;

function doneWho(item) {
  return [item.assigned_to_name, ...(item.collaborators || []).map((p) => p.name)].filter(Boolean);
}

const DoneTaskRow = React.memo(function DoneTaskRow({ item, showWho }) {
  const navigate = useNavigate();
  const who = showWho ? doneWho(item).join("، ") : "";
  const meta = [item.done_time ? faNum(item.done_time) : "", who, !showWho && item.mine === "collaborator" ? "به‌عنوان همکار" : ""].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={() => navigate(`/tasks/${item.id}`)}
      className="w-full text-right rounded-xl bg-success-soft border border-success/20 px-3 py-2.5 min-h-11 touch-manipulation select-none active:opacity-80"
    >
      <span className="flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-1" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium leading-6 line-clamp-2 break-words"><InlineText text={item.title} /></span>
          {meta ? <span className="mt-0.5 block text-xs text-muted-foreground truncate">{meta}</span> : null}
        </span>
      </span>
    </button>
  );
});

const DoneDaySection = React.memo(function DoneDaySection({ items, showWho, dayIso }) {
  const [person, setPerson] = useState("");
  const [expanded, setExpanded] = useState(false);
  useEffect(() => { setPerson(""); setExpanded(false); }, [dayIso]);
  const people = useMemo(() => {
    if (!showWho) return [];
    const map = new Map();
    const bump = (id, name) => {
      if (!id) return;
      const row = map.get(id) || { id, name: name || "بدون نام", count: 0 };
      row.count += 1;
      map.set(id, row);
    };
    items.forEach((item) => {
      bump(item.assigned_to_id, item.assigned_to_name);
      (item.collaborators || []).forEach((p) => bump(p.id, p.name));
    });
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fa"));
  }, [items, showWho]);
  const list = useMemo(
    () => (person ? items.filter((item) => item.assigned_to_id === person || (item.collaborators || []).some((p) => p.id === person)) : items),
    [items, person]
  );
  if (!items.length) return <p className="text-sm text-muted-foreground">در این روز کار تکمیل‌شده‌ای نیست.</p>;
  const visible = expanded ? list : list.slice(0, DONE_PREVIEW);
  const chip = (active) => `shrink-0 min-h-9 px-3 rounded-full text-xs font-medium touch-manipulation select-none ${active ? "bg-success text-success-foreground" : "bg-muted text-foreground"}`;
  return (
    <div className="space-y-2">
      {people.length > 1 ? (
        <div className="flex gap-1.5 overflow-x-auto overscroll-x-contain pb-1 -mx-1 px-1" role="group" aria-label="فیلتر بر اساس فرد">
          <button type="button" className={chip(!person)} aria-pressed={!person} onClick={() => { setPerson(""); setExpanded(false); }}>
            همه {faNum(items.length)}
          </button>
          {people.map((p) => (
            <button key={p.id} type="button" className={chip(person === p.id)} aria-pressed={person === p.id} onClick={() => { setPerson(person === p.id ? "" : p.id); setExpanded(false); }}>
              {p.name} {faNum(p.count)}
            </button>
          ))}
        </div>
      ) : null}
      {visible.map((item) => <DoneTaskRow key={item.id} item={item} showWho={showWho} />)}
      {list.length > DONE_PREVIEW ? (
        <button type="button" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded} className="min-h-11 text-sm font-medium text-success touch-manipulation select-none">
          {expanded ? "بستن" : `+${faNum(list.length - DONE_PREVIEW)} کار تکمیل‌شدهٔ دیگر`}
        </button>
      ) : null}
    </div>
  );
});

const TeamReportPeek = React.memo(function TeamReportPeek({ report, name }) {
  const [open, setOpen] = useState(false);
  const preview = useMemo(() => cheapPreview(report.work_report_text, 160), [report.work_report_text]);

  useEffect(() => {
    setOpen(false);
  }, [report.id]);

  return (
    <article className="rounded-xl bg-muted/50 p-3 [contain:content]">
      {name ? <p className="text-sm font-medium mb-0.5">{name}</p> : null}
      {open ? (
        <WorkReportBody html={report.work_report_text} className="mt-2" />
      ) : (
        <p className="text-sm leading-6 mt-1 text-foreground/90 line-clamp-3 break-words">
          {preview.text || "—"}
          {preview.isLong ? "…" : ""}
        </p>
      )}
      {preview.isLong ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-1 min-h-11 text-sm font-medium text-primary touch-manipulation select-none"
        >
          {open ? "بستن" : "مشاهده کامل"}
        </button>
      ) : null}
    </article>
  );
});

const TeamDayBoard = React.memo(function TeamDayBoard({ reports, dayTasks, doneItems, dayIso, onlyIds }) {
  const [openId, setOpenId] = useState("");
  const people = useMemo(() => {
    const map = new Map();
    (reports || []).forEach((report) => {
      map.set(report.user_id, {
        id: report.user_id,
        name: report.user_name || "بدون نام",
        report: report.work_report_text || "",
        tasks: [],
      });
    });
    (dayTasks || []).forEach((task) => {
      const id = task.assigned_to_id || task.creator_id || task.assigned_to_name || task.id;
      const name = task.assigned_to_name || task.creator_name || "بدون نام";
      if (!map.has(id)) map.set(id, { id, name, report: "", tasks: [] });
      const row = map.get(id);
      if (!row.tasks.some((item) => item.id === task.id)) row.tasks.push(task);
    });
    (doneItems || []).forEach((item) => {
      const owners = [{ id: item.assigned_to_id, name: item.assigned_to_name }, ...(item.collaborators || [])];
      owners.forEach((owner) => {
        if (!owner.id || (onlyIds && !onlyIds.has(owner.id))) return;
        if (!map.has(owner.id)) map.set(owner.id, { id: owner.id, name: owner.name || "بدون نام", report: "", tasks: [] });
        const row = map.get(owner.id);
        const doneTask = { id: item.id, title: item.title, doneToday: true };
        const at = row.tasks.findIndex((t) => t.id === item.id);
        if (at >= 0) row.tasks[at] = doneTask;
        else row.tasks.push(doneTask);
      });
    });
    map.forEach((row) => {
      row.doneCount = row.tasks.filter((t) => t.doneToday).length;
      row.tasks.sort((a, b) => Number(Boolean(b.doneToday)) - Number(Boolean(a.doneToday)));
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "fa"));
  }, [reports, dayTasks, doneItems, onlyIds]);

  useEffect(() => {
    setOpenId("");
  }, [dayIso]);

  if (!people.length) {
    return <p className="text-sm text-muted-foreground">در این روز گزارش یا وظیفه‌ای ثبت نشده است.</p>;
  }
  return (
    <div className="space-y-2">
      {people.map((person) => {
        const open = openId === person.id;
        const preview = cheapPreview(person.report, 180);
        return (
          <article key={person.id} className="rounded-xl border border-border/60 p-3 [contain:content]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium truncate">{person.name}</p>
              <span className="text-xs text-muted-foreground shrink-0">
                {faNum(person.tasks.length)} وظیفه
                {person.doneCount ? <span className="text-success font-medium"> · {faNum(person.doneCount)} تکمیل</span> : null}
              </span>
            </div>
            {preview.text ? (
              <div className="mt-1">
                {open ? (
                  <WorkReportBody html={person.report} className="text-sm" />
                ) : (
                  <p className="text-sm text-muted-foreground leading-6 line-clamp-2 break-words">{preview.text}</p>
                )}
                {preview.isLong || person.tasks.length > 2 ? (
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? "" : person.id)}
                    aria-expanded={open}
                    className="min-h-11 text-sm font-medium text-primary touch-manipulation select-none"
                  >
                    {open ? "بستن" : "مشاهده کامل"}
                  </button>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground mt-1">گزارش روزانه ندارد</p>
            )}
            {!preview.text && person.tasks.length > 2 ? (
              <button
                type="button"
                onClick={() => setOpenId(open ? "" : person.id)}
                aria-expanded={open}
                className="min-h-11 text-sm font-medium text-primary touch-manipulation select-none"
              >
                {open ? "بستن" : "مشاهده کامل"}
              </button>
            ) : null}
            {person.tasks.length > 0 && (
              <ul className="mt-1 space-y-1">
                {(open ? person.tasks : person.tasks.slice(0, 2)).map((task) => (
                  <li key={task.id} className={`text-sm truncate ${task.doneToday ? "text-success" : ""}`}>
                    {task.doneToday ? <CheckCircle2 className="inline w-3.5 h-3.5 ml-1 align-[-2px]" aria-label="تکمیل‌شده" /> : null}
                    {task.title}
                  </li>
                ))}
                {!open && person.tasks.length > 2 && (
                  <li className="text-xs text-muted-foreground">{faNum(person.tasks.length - 2)} وظیفهٔ دیگر</li>
                )}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
});

const DayCell = React.memo(function DayCell({ cell, isSelected, hasReport, dots, doneCount = 0, onSelect }) {
  const tone = isSelected
    ? "bg-primary text-primary-foreground"
    : cell.isOff
      ? "bg-error/10 text-error"
      : cell.isToday
        ? "bg-primary/15 text-primary"
        : cell.hasTasks || doneCount > 0
          ? "bg-muted text-foreground"
          : `text-foreground ${HOVER_BG}`;
  return (
    <button
      type="button"
      onClick={() => onSelect(cell.date)}
      className={`relative mx-auto flex size-11 md:size-12 shrink-0 flex-col items-center justify-center rounded-2xl touch-manipulation select-none overflow-hidden active:opacity-80 ${tone}`}
      aria-label={doneCount > 0 ? `${cell.label}، ${faNum(doneCount)} کار تکمیل‌شده` : cell.label}
      aria-pressed={isSelected}
      title={cell.holidayName || (cell.isOff ? "جمعه، تعطیل رسمی" : undefined)}
    >
      {hasReport ? (
        <span className={`absolute top-1 left-1 w-1.5 h-1.5 rounded-full ${isSelected ? "bg-primary-foreground" : "bg-primary"}`} />
      ) : null}
      {doneCount > 0 ? (
        <span aria-hidden="true" className={`absolute top-0.5 right-0.5 min-w-4 h-4 px-0.5 rounded-full text-[10px] font-bold leading-4 text-center tabular-nums ${isSelected ? "bg-primary-foreground text-primary" : "bg-success text-success-foreground"}`}>
          {doneCount > 9 ? "۹+" : faNum(doneCount)}
        </span>
      ) : null}
      <span className={`text-base font-semibold tabular-nums leading-none ${cell.isOff && !isSelected ? "text-error" : ""} ${cell.isToday && !isSelected && !cell.isOff ? "text-primary" : ""}`}>
        {cell.dayFa}
      </span>
      {dots.length > 0 ? (
        <span className="flex gap-0.5 mt-0.5 items-center">
          {dots.map((cls, idx) => (
            <span key={idx} className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-primary-foreground/80" : cls}`} />
          ))}
          {cell.extraTasks ? (
            <span className={`text-[11px] leading-none ${isSelected ? "text-primary-foreground/80" : "text-muted-foreground"}`}>+</span>
          ) : null}
        </span>
      ) : null}
    </button>
  );
});

function statusDot(task) {
  if (task.status === "Done") return "bg-success";
  if (task.status === "Delayed") return "bg-warning";
  if (task.status === "Blocked") return "bg-error";
  if (task.status === "In Progress") return "bg-primary";
  if (task.status === "Paused") return "bg-warning";
  return "bg-muted-foreground";
}

function OwnDayReportActions({ canWrite, hasReport, onWrite }) {
  if (!canWrite || !onWrite) return null;
  return (
    <button
      type="button"
      onClick={onWrite}
      className="w-full min-h-11 flex items-center justify-center gap-1.5 text-sm bg-primary/15 text-primary px-3 rounded-2xl font-medium btn-press touch-manipulation"
    >
      {hasReport ? <Pencil className="w-4 h-4" aria-hidden="true" /> : <PlusCircle className="w-4 h-4" aria-hidden="true" />}
      {hasReport ? "ویرایش گزارش این روز" : "ثبت گزارش این روز"}
    </button>
  );
}

function DayPanel({
  selectedLabel,
  holidayName,
  isFullAdmin,
  isTeamManager,
  report,
  teamOthersReports,
  teamDayReports,
  dayTasks,
  dayIso,
  selectedDone,
  selectedOpen,
  selectedTasks,
  onCreateTask,
  canWriteReport,
  onWriteReport,
  isSupervisor,
  showOwnReport,
  teamIds,
}) {
  if (isSupervisor) {
    // v6.8: section head — own + direct reports' daily reports and tasks, per person.
    return (
      <div className="flex flex-col min-h-0 gap-3 [contain:content]">
        <div>
          <h2 className="font-bold text-base">گزارش و کارهای تیم</h2>
          <p className="text-sm text-muted-foreground mt-1">{selectedLabel}</p>
          {holidayName ? <p className="text-sm font-medium text-error mt-1">{holidayName}</p> : null}
        </div>
        {showOwnReport ? <OwnDayReportActions canWrite={canWriteReport} hasReport={!!report} onWrite={onWriteReport} /> : null}
        <TeamDayBoard reports={teamDayReports} dayTasks={dayTasks} doneItems={selectedDone} dayIso={dayIso} onlyIds={teamIds} />
      </div>
    );
  }
  if (isFullAdmin) {
    return (
      <div className="flex flex-col min-h-0 gap-3 [contain:content]">
        <OwnDayReportActions canWrite={canWriteReport} hasReport={!!report} onWrite={onWriteReport} />
        {report ? <CalendarDayReport report={report} /> : null}
        <TeamDayBoard reports={teamDayReports} dayTasks={dayTasks} doneItems={selectedDone} dayIso={dayIso} />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-0 gap-3 [contain:content]">
      <div>
        <h2 className="font-bold text-base">کارهای انجام‌شده</h2>
        <p className="text-sm text-muted-foreground mt-1">{selectedLabel}</p>
        {holidayName ? <p className="text-sm font-medium text-error mt-1">{holidayName}</p> : null}
      </div>
      <OwnDayReportActions canWrite={canWriteReport} hasReport={!!report} onWrite={onWriteReport} />
      <CalendarDayReport report={report} />
      {isTeamManager && teamOthersReports.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">گزارش روزانهٔ تیم</p>
          {teamOthersReports.map((r) => <TeamReportPeek key={r.id} report={r} name={r.user_name} />)}
        </div>
      ) : null}
      <DoneDaySection items={selectedDone} showWho={isTeamManager} dayIso={dayIso} />
      {selectedOpen.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">سایر وظایف این روز</p>
          {selectedOpen.map((task) => <DayTaskRow key={task.id} task={task} />)}
        </div>
      ) : null}
      {selectedTasks.length === 0 && selectedDone.length === 0 && onCreateTask ? (
        <div className="text-center py-6">
          <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">وظیفه‌ای در این روز نیست</p>
          <button type="button" onClick={onCreateTask} className="mt-3 text-sm text-primary font-medium min-h-11 px-3 rounded-2xl touch-manipulation">
            ایجاد وظیفه برای این روز
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function Calendar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const today = getTodayPersian();
  const wide = useWideCalendar();
  const [year, setYear] = useState(today.year);
  const [month, setMonth] = useState(today.month);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [showForm, setShowForm] = useState(false);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [daySheetOpen, setDaySheetOpen] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const queryClient = useQueryClient();

  // v6.8: a plain user with direct reports (section head) gets a team view.
  const { data: teamMembers = EMPTY_TASKS } = useQuery({
    queryKey: ["team", "members", user?.id],
    queryFn: async () => {
      const res = await fetch("/api/v1/team/members", { credentials: "include", cache: "no-store" });
      if (!res.ok) return [];
      const data = await res.json();
      return data?.members || [];
    },
    enabled: !!user && user.role === "user",
    staleTime: 5 * 60 * 1000,
  });
  const isSupervisor = user?.role === "user" && teamMembers.length > 1;
  const teamIds = useMemo(() => new Set(teamMembers.map((m) => m.id)), [teamMembers]);
  const [person, setPerson] = useState("");

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", "calendar", user?.id, user?.role, user?.department],
    queryFn: async () => {
      if (user.role === "super_admin" || user.role === "admin") return await base44.entities.Task.list("-created_date", 300);
      if (user.role === "manager" && user.department) return await base44.entities.Task.filter({ department: user.department }, "-created_date", 300);
      if (user.role === "manager") return await base44.entities.Task.list("-created_date", 300);
      return await base44.entities.Task.filter({ assigned_to_id: user.id }, "-created_date", 100);
    },
    enabled: !!user,
  });

  const { data: myReports = [] } = useQuery({
    queryKey: ["dailyWorkReport", "history", user?.id],
    queryFn: async () => {
      const session = JSON.parse(localStorage.getItem("shatouflow_session") || "{}");
      const res = await base44.functions.invoke("employeeAuth", {
        action: "listMyWorkReports",
        employee_id: session.employee_id,
      });
      return res.data?.reports || [];
    },
    enabled: !!user,
  });

  const reportsByDate = useMemo(() => {
    const map = {};
    myReports.forEach((r) => {
      if (!r.report_date) return;
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(r.report_date));
      const day = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(r.report_date);
      map[dateKey(day)] = r;
    });
    return map;
  }, [myReports]);

  const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);

  const doneRange = useMemo(() => {
    const days = grid.filter(Boolean);
    return days.length ? { start: civilDate(days[0].date), end: civilDate(days[days.length - 1].date) } : null;
  }, [grid]);

  const { data: doneItems = EMPTY_TASKS } = useQuery({
    queryKey: ["tasks", "calendar-done", user?.id, doneRange?.start, doneRange?.end],
    queryFn: async () => {
      const url = new URL("/api/v1/calendar/done", window.location.origin);
      url.searchParams.set("start", doneRange.start);
      url.searchParams.set("end", doneRange.end);
      const res = await fetch(url.toString(), { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error(`calendar done ${res.status}`);
      const data = await res.json();
      return data?.items || [];
    },
    enabled: !!user && !!doneRange,
  });

  const { data: teamCal = null } = useQuery({
    queryKey: ["tasks", "calendar-team", user?.id, doneRange?.start, doneRange?.end],
    queryFn: async () => {
      const url = new URL("/api/v1/calendar/team", window.location.origin);
      url.searchParams.set("start", doneRange.start);
      url.searchParams.set("end", doneRange.end);
      const res = await fetch(url.toString(), { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error(`calendar team ${res.status}`);
      return await res.json();
    },
    enabled: isSupervisor && !!doneRange,
  });

  const effTasks = useMemo(() => {
    if (!isSupervisor) return tasks;
    const list = teamCal?.tasks || EMPTY_TASKS;
    return person ? list.filter((t) => t.assigned_to_id === person) : list;
  }, [isSupervisor, tasks, teamCal, person]);

  const effDone = useMemo(() => {
    if (!isSupervisor) return doneItems;
    const list = teamCal?.done || EMPTY_TASKS;
    return person
      ? list.filter((i) => i.assigned_to_id === person || (i.collaborators || []).some((p) => p.id === person))
      : list;
  }, [isSupervisor, doneItems, teamCal, person]);

  const teamReports = useMemo(() => {
    if (!isSupervisor) return EMPTY_TASKS;
    const list = teamCal?.reports || EMPTY_TASKS;
    return person ? list.filter((r) => r.user_id === person) : list;
  }, [isSupervisor, teamCal, person]);

  const teamReportDays = useMemo(() => {
    const map = {};
    teamReports.forEach((r) => { const d = civilFromValue(r.report_date); if (d) map[d] = true; });
    return map;
  }, [teamReports]);

  const doneByCivil = useMemo(() => {
    const map = {};
    effDone.forEach((item) => {
      if (!item.done_day) return;
      (map[item.done_day] || (map[item.done_day] = [])).push(item);
    });
    return map;
  }, [effDone]);

  const tasksByDate = useMemo(() => {
    const map = {};
    effTasks.forEach((t) => {
      if (!t.deadline) return;
      const key = dateKey(new Date(t.deadline));
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });
    return map;
  }, [effTasks]);

  const tasksByCivil = useMemo(() => {
    const map = {};
    const add = (iso, task) => {
      if (!iso) return;
      const list = map[iso] || (map[iso] = []);
      if (!list.some((item) => item.id === task.id)) list.push(task);
    };
    effTasks.forEach((task) => {
      add(civilFromValue(task.deadline), task);
      add(civilFromValue(task.created_date), task);
    });
    return map;
  }, [effTasks]);

  const monthName = PERSIAN_MONTHS[month - 1];

  const cells = useMemo(() => {
    return grid.map((raw, i) => {
      if (!raw) return { i, empty: true };
      const key = dateKey(raw.date);
      const parts = getPersianDateParts(raw.date);
      const holidayName = officialHolidayName(parts.year, parts.month, parts.day);
      const isOff = Boolean(holidayName) || isIranWeekend(raw.date);
      const dayTasks = tasksByDate[key] || [];
      const extra = dayTasks.length > 3;
      const dots = dayTasks.slice(0, 3).map(statusDot);
      const label = `${weekdayFa(raw.date)} ${faNum(raw.day)} ${monthName}`;
      return {
        i,
        empty: false,
        date: raw.date,
        key,
        dayFa: faNum(raw.day),
        isToday: raw.isToday,
        holidayName,
        isOff,
        hasTasks: dayTasks.length > 0,
        extraTasks: extra,
        dots,
        label,
      };
    });
  }, [grid, tasksByDate, monthName]);

  const selectedKey = selectedDate ? dateKey(selectedDate) : "";
  const todayIso = civilDate(new Date());
  const selectedTasks = selectedKey ? (tasksByDate[selectedKey] || EMPTY_TASKS) : EMPTY_TASKS;
  const selectedDone = selectedDate ? (doneByCivil[civilDate(selectedDate)] || EMPTY_TASKS) : EMPTY_TASKS;
  const selectedOpen = useMemo(() => selectedTasks.filter((task) => task.status !== "Done"), [selectedTasks]);
  const isFullAdmin = user?.role === "admin" || user?.role === "super_admin";
  const isTeamManager = user?.role === "manager";
  const dayIso = selectedDate ? civilDate(selectedDate) : "";
  const { data: teamDayReports = [] } = useQuery({
    queryKey: ["dailyWorkReport", "calendar-day", dayIso, user?.id],
    queryFn: async () => {
      const res = await base44.functions.invoke("employeeAuth", {
        action: "listTeamWorkReports",
        report_date: dayIso,
      });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data?.reports || [];
    },
    enabled: (isFullAdmin || isTeamManager) && !!dayIso,
  });
  const supDayReports = useMemo(
    () => (isSupervisor && dayIso ? teamReports.filter((r) => civilFromValue(r.report_date) === dayIso) : EMPTY_TASKS),
    [isSupervisor, dayIso, teamReports]
  );
  const teamOthersReports = useMemo(
    () => (isTeamManager ? teamDayReports.filter((r) => r.user_id !== user?.id) : []),
    [isTeamManager, teamDayReports, user?.id]
  );

  const selectedCell = useMemo(
    () => cells.find((cell) => !cell.empty && cell.key === selectedKey) || null,
    [cells, selectedKey]
  );
  const selectedHoliday = selectedCell?.holidayName || "";
  const selectedLabel = selectedCell?.label || "";

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(year - 1); }
    else setMonth(month - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(year + 1); }
    else setMonth(month + 1);
  };

  const goToday = () => {
    const t = getTodayPersian();
    setYear(t.year);
    setMonth(t.month);
    setSelectedDate(new Date());
  };

  const handleSyncGoogle = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await base44.functions.invoke("googleCalendarSync", { action: "syncAllTasks" });
      setSyncResult(res.data || { error: "نامشخص" });
    } catch (e) {
      setSyncResult({ error: e.message || "خطا در همگام‌سازی" });
    }
    setSyncing(false);
  };

  const handleDayClick = useCallback((date) => {
    setSelectedDate(date);
    if (!wide) setDaySheetOpen(true);
  }, [wide]);

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      await base44.entities.Folder.create({
        name: newFolderName.trim(),
        creator_id: user.id,
        creator_name: user.full_name,
        color: "blue",
        sort_order: 0,
      });
      setNewFolderName("");
      setShowFolderForm(false);
      queryClient.invalidateQueries({ queryKey: ["folders"] });
    } catch (e) { console.error(e); }
    setCreatingFolder(false);
  };

  const ownDayReport = selectedKey ? reportsByDate[selectedKey] : null;
  const canWriteReport = Boolean(dayIso && dayIso <= todayIso);
  const openDayReport = () => {
    setShowReportModal(true);
    if (!wide) setDaySheetOpen(false);
  };

  const dayPanel = selectedDate ? (
    <DayPanel
      selectedLabel={selectedLabel}
      holidayName={selectedHoliday}
      isFullAdmin={isFullAdmin}
      isTeamManager={isTeamManager}
      report={ownDayReport}
      teamOthersReports={teamOthersReports}
      teamDayReports={isSupervisor ? supDayReports : teamDayReports}
      isSupervisor={isSupervisor}
      showOwnReport={!person || person === user?.id}
      teamIds={teamIds}
      dayTasks={tasksByCivil[dayIso] || EMPTY_TASKS}
      dayIso={dayIso}
      selectedDone={selectedDone}
      selectedOpen={selectedOpen}
      selectedTasks={selectedTasks}
      onCreateTask={wide ? undefined : () => { setShowForm(true); setDaySheetOpen(false); }}
      canWriteReport={canWriteReport}
      onWriteReport={openDayReport}
    />
  ) : null;

  if (isLoading) {
    return (
      <div className="py-6">
        <div className="skeleton h-8 w-32 mb-4" />
        <div className="skeleton h-64 w-full rounded-2xl mb-4" />
      </div>
    );
  }

  return (
    <div className="py-6 md:py-3">
      <div className="md:flex md:items-start md:gap-4">
      {wide ? (
        <aside className="flex flex-col w-72 lg:w-80 shrink-0 gap-3">
          <button type="button" onClick={() => setShowForm(true)} className="w-full min-h-11 shrink-0 flex items-center justify-center gap-1.5 text-sm bg-primary text-primary-foreground px-4 rounded-2xl font-medium btn-press touch-manipulation">
            <Plus className="w-4 h-4" aria-hidden="true" /> ایجاد وظیفه
          </button>
          <button type="button" onClick={() => setShowFolderForm(true)} className="w-full min-h-11 shrink-0 flex items-center justify-center gap-1.5 text-sm bg-muted text-foreground px-4 rounded-2xl font-medium btn-press touch-manipulation">
            <FolderPlus className="w-4 h-4" aria-hidden="true" /> ایجاد پوشه
          </button>
          <div className="card-soft p-3 max-h-[min(70dvh,36rem)] overflow-y-auto overscroll-contain">
            {isFullAdmin ? <h2 className="font-bold text-base mb-2">کارهای این روز</h2> : null}
            {dayPanel}
          </div>
        </aside>
      ) : null}

      <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-3 mb-6 md:mb-3">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-primary" aria-hidden="true" /> تقویم
        </h1>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleSyncGoogle} disabled={syncing} className="text-sm bg-success-soft text-success px-3 min-h-11 rounded-2xl font-medium btn-press inline-flex items-center gap-1 disabled:opacity-50 touch-manipulation" aria-label="همگام‌سازی با گوگل">
            {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">گوگل</span>
          </button>
          <button type="button" onClick={goToday} className="text-sm bg-primary/15 text-primary px-3 min-h-11 rounded-2xl font-medium btn-press touch-manipulation">
            امروز
          </button>
        </div>
      </div>

      {syncResult ? (
        <div className={`card-soft p-4 mb-4 text-sm ${syncResult.error ? "text-error" : "text-success"}`}>
          {syncResult.error ? `خطا: ${syncResult.error}` : `${syncResult.synced || 0} وظیفه همگام شد`}
        </div>
      ) : null}

      {isSupervisor ? (
        <div className="card-soft p-3 mb-4 max-w-xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-sm font-bold flex items-center gap-1.5 min-w-0">
              <Users className="w-4 h-4 text-primary shrink-0" aria-hidden="true" /> <span className="truncate">تیم من</span>
            </p>
            <button type="button" onClick={() => navigate("/reports")} className="shrink-0 text-xs font-medium text-primary bg-primary/10 px-3 min-h-9 rounded-full inline-flex items-center gap-1 btn-press touch-manipulation">
              <FileText className="w-3.5 h-3.5" aria-hidden="true" /> گزارش بازه‌ای تیم
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto overscroll-x-contain pb-1 -mx-1 px-1" role="group" aria-label="نمایش تقویم برای">
            {[{ id: "", name: "همه تیم" }, ...teamMembers.map((m) => ({ id: m.id, name: m.self ? "خودم" : m.name }))].map((m) => {
              const active = person === m.id;
              return (
                <button
                  key={m.id || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPerson(m.id)}
                  className={`shrink-0 min-h-9 px-3 rounded-full text-xs font-medium whitespace-nowrap touch-manipulation select-none btn-press ${active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="card-soft p-4 mb-4 max-w-xl">
        <div className="flex items-center justify-between mb-3">
          <button type="button" onClick={prevMonth} className="min-h-11 min-w-11 rounded-2xl bg-muted text-foreground inline-flex items-center justify-center btn-press touch-manipulation" aria-label="ماه قبل">
            <ChevronRight className="w-5 h-5" />
          </button>
          <h2 className="font-bold text-lg text-foreground">{formatPersianMonthYear(year, month)}</h2>
          <button type="button" onClick={nextMonth} className="min-h-11 min-w-11 rounded-2xl bg-muted text-foreground inline-flex items-center justify-center btn-press touch-manipulation" aria-label="ماه بعد">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {PERSIAN_WEEKDAYS_FULL.map((day) => (
            <div key={day} className="text-center text-xs font-bold text-foreground leading-tight py-1">{day}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            if (cell.empty) return <div key={cell.i} className="h-11 md:h-12" />;
            return (
              <DayCell
                key={cell.key}
                cell={cell}
                isSelected={selectedKey === cell.key}
                hasReport={isSupervisor ? !!teamReportDays[civilDate(cell.date)] : !!reportsByDate[cell.key]}
                dots={cell.dots}
                doneCount={(doneByCivil[civilDate(cell.date)] || EMPTY_TASKS).length}
                onSelect={handleDayClick}
              />
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-x-4 gap-y-2 flex-wrap mb-6 md:mb-0 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-muted-foreground" /> در صف</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary" /> در حال انجام</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-warning" /> متوقف</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-error" /> مسدود</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-warning" /> تأخیر</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-success" /> تکمیل</span>
        <span className="flex items-center gap-1.5"><span className="min-w-4 h-4 px-0.5 rounded-full bg-success text-success-foreground text-[10px] font-bold leading-4 text-center">۲</span> تکمیل‌شده در آن روز</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary" /> گزارش روزانه</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-error" /> تعطیل رسمی</span>
      </div>
      </div>
      </div>

      {!wide ? (
        <div className="flex gap-3">
          <button type="button" onClick={() => setShowForm(true)} className="flex-1 min-h-11 flex items-center justify-center gap-1.5 text-sm bg-primary text-primary-foreground px-4 py-2.5 rounded-2xl font-medium btn-press touch-manipulation">
            <Plus className="w-4 h-4" aria-hidden="true" /> ایجاد وظیفه
            {selectedCell ? <span className="text-xs opacity-80">— {selectedCell.label}</span> : null}
          </button>
          <button type="button" onClick={() => setShowFolderForm(true)} className="min-h-11 flex items-center justify-center gap-1.5 text-sm bg-muted text-foreground px-4 py-2.5 rounded-2xl font-medium btn-press touch-manipulation">
            <FolderPlus className="w-4 h-4" aria-hidden="true" /> <span className="hidden sm:inline">پوشه</span>
          </button>
        </div>
      ) : null}

      {!wide && daySheetOpen && selectedDate ? (
        <div>
          <div className="fixed inset-0 z-[60] bg-black/40" onClick={() => setDaySheetOpen(false)} />
          <div
            className="z-[61] bg-card text-card-foreground flex flex-col pb-safe fixed bottom-0 left-0 right-0 rounded-t-2xl max-h-[min(75dvh,75vh)]"
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label={selectedLabel}
          >
            <div className="flex justify-center pt-2 pb-1">
              <div className="w-10 h-1 rounded-full bg-muted" />
            </div>
            <div className="flex items-center justify-between p-4">
              <div>
                <h3 className="font-bold text-base">{selectedLabel}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selectedTasks.length > 0 ? `${faNum(selectedTasks.length)} وظیفه` : "بدون وظیفه"}
                  {selectedDone.length > 0 ? <span className="text-success font-medium"> · {faNum(selectedDone.length)} تکمیل‌شده</span> : null}
                </p>
              </div>
              <button type="button" onClick={() => setDaySheetOpen(false)} className="text-muted-foreground text-sm min-h-11 min-w-11 rounded-2xl touch-manipulation">بستن</button>
            </div>
            <div className="overflow-y-auto flex-1 p-4 pt-0 overscroll-contain touch-pan-y">
              {dayPanel}
            </div>
          </div>
        </div>
      ) : null}

      {showFolderForm ? (
        <div className="fixed inset-0 z-[65] bg-black/40 flex items-center justify-center p-6" onClick={() => setShowFolderForm(false)}>
          <div className="bg-card text-card-foreground rounded-2xl p-5 max-w-sm w-full shadow-lift dark:border dark:border-white/10" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-primary" aria-hidden="true" />
              ایجاد پوشه
            </h3>
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && newFolderName.trim()) handleCreateFolder(); if (e.key === "Escape") setShowFolderForm(false); }}
              placeholder="نام پوشه..."
              className="w-full bg-muted rounded-2xl px-3 py-2.5 h-12 min-h-11 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary/30 mb-4"
            />
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowFolderForm(false)} className="flex-1 min-h-11 py-2.5 rounded-2xl bg-muted text-foreground text-sm font-medium btn-press touch-manipulation">انصراف</button>
              <button type="button" onClick={handleCreateFolder} disabled={!newFolderName.trim() || creatingFolder} className="flex-1 min-h-11 py-2.5 rounded-2xl bg-primary text-primary-foreground text-sm font-bold btn-press disabled:opacity-50 touch-manipulation">
                {creatingFolder ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "ایجاد"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <TaskFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["tasks"] })}
        defaultDeadline={selectedDate ? new Date(new Date(selectedDate).setHours(12, 0, 0, 0)) : null}
      />

      <AddWorkReportModal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "history"] });
          queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "calendar-day"] });
          queryClient.invalidateQueries({ queryKey: ["dailyWorkReport", "today"] });
        }}
        editMode={Boolean(ownDayReport)}
        existingReport={ownDayReport}
        reportDate={dayIso}
        dateLabel={selectedLabel}
      />
    </div>
  );
}
