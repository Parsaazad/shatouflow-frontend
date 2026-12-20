import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, KeyboardSensor, useSensor, useSensors,
  pointerWithin, rectIntersection, closestCenter, getFirstCollision, useDroppable, MeasuringStrategy,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Calendar, Plus, ChevronsRight, ChevronsLeft, Tag } from "lucide-react";
import { getPriorityConfig } from "@/lib/constants";
import { useAuth } from "@/lib/AuthContext";
import UserAvatar from "@/components/UserAvatar";
import TaskPeekPanel from "@/components/TaskPeekPanel";
import InlineText from "@/components/InlineText";
import LiveWorkTime from "@/components/LiveWorkTime";
import CodeTextInput from "@/components/CodeTextInput";

// v6.5 — Plane-style Kanban: status columns with counts, quick-add, drag & drop
// between and within columns (mouse, touch long-press, keyboard) via @dnd-kit,
// optimistic status update with rollback, collapsible columns, peek panel,
// horizontal snap scrolling on mobile. Card order inside a column is kept per
// user in localStorage (no schema change).

const BOARD_COLUMNS = [
  { id: "To Do", label: "در صف", bar: "bg-muted-foreground" },
  { id: "In Progress", label: "در حال انجام", bar: "bg-primary" },
  { id: "Paused", label: "متوقف", bar: "bg-warning" },
  { id: "Blocked", label: "مسدود", bar: "bg-error" },
  { id: "Done", label: "تکمیل‌شده", bar: "bg-success" },
];
const COL_IDS = BOARD_COLUMNS.map((c) => c.id);
const COL_PREFIX = "col:";
const fa = (n) => Number(n || 0).toLocaleString("fa-IR");

const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

function statusOf(task, pending) {
  const p = pending?.get(String(task.id));
  if (p) return p;
  return COL_IDS.includes(task.status) ? task.status : "To Do";
}

function buildColumns(tasks, pending, order) {
  const cols = Object.fromEntries(COL_IDS.map((id) => [id, []]));
  (tasks || []).forEach((t) => cols[statusOf(t, pending)].push(String(t.id)));
  COL_IDS.forEach((id) => {
    const rank = new Map((order?.[id] || []).map((x, i) => [x, i]));
    const known = cols[id].filter((x) => rank.has(x)).sort((a, b) => rank.get(a) - rank.get(b));
    const fresh = cols[id].filter((x) => !rank.has(x));
    cols[id] = [...known, ...fresh];
  });
  return cols;
}

function CardBody({ task, overlay = false }) {
  const priority = getPriorityConfig(task.personal_priority || task.priority);
  const delayed = Boolean(task.is_delayed);
  const running = task.status === "In Progress" && task.timer_started_at;
  const deadline = task.deadline ? new Date(task.deadline).toLocaleDateString("fa-IR", { month: "short", day: "numeric" }) : "";
  const tags = (task.tags || []).slice(0, 2);
  return (
    <div className={`card-soft kb-card ${overlay ? "kb-card-overlay" : ""} ${delayed ? "ring-1 ring-warning/40" : ""} ${task.status === "Blocked" ? "ring-1 ring-error/40" : ""}`}>
      <div className="flex items-start gap-1.5">
        {running && <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary timer-pulse shrink-0" title="در حال اجرا" />}
        <h3 className="text-[13px] font-semibold leading-snug text-foreground line-clamp-3 flex-1"><InlineText text={task.title} /></h3>
      </div>
      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
        {running && (
          <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary/15 text-primary">
            <LiveWorkTime task={task} className="tabular-nums" />
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md" style={{ backgroundColor: priority.color + "1f", color: priority.color }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
          {priority.label}
        </span>
        {deadline && (
          <span className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-md bg-muted ${delayed ? "text-warning font-semibold" : "text-muted-foreground"}`}>
            <Calendar className="w-3 h-3" /> {deadline}
          </span>
        )}
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-md bg-brand-blue-50 text-brand-blue max-w-[7rem]">
            <Tag className="w-2.5 h-2.5 shrink-0" /><span className="truncate">{t}</span>
          </span>
        ))}
        {task.assigned_to_name && (
          <UserAvatar id={task.assigned_to_id} name={task.assigned_to_name}
            className="ms-auto w-6 h-6 rounded-full bg-brand-orange text-white text-[9px] font-bold ring-2 ring-card" />
        )}
      </div>
    </div>
  );
}
const MemoCardBody = memo(CardBody);

function SortableCard({ task, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: String(task.id) });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`kb-card-wrap ${isDragging ? "kb-card-ghost" : ""}`}
      onClick={() => onOpen(task)}
      onContextMenu={(e) => e.preventDefault()}
      {...attributes}
      {...listeners}
      aria-roledescription="کارت قابل جابه‌جایی"
    >
      <MemoCardBody task={task} />
    </div>
  );
}
const MemoSortableCard = memo(SortableCard);

function QuickAdd({ columnId, onCreate, open, setOpen }) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e) => {
    e?.preventDefault();
    const v = title.trim();
    if (!v || saving) return;
    setSaving(true);
    try { await onCreate(columnId, v); setTitle(""); } finally { setSaving(false); }
  };
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="w-full min-h-10 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/80 inline-flex items-center justify-center gap-1 btn-press">
        <Plus className="w-3.5 h-3.5" /> وظیفه جدید
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-1.5 card-soft p-2">
      <CodeTextInput autoFocus value={title} onChange={setTitle}
        onSubmit={() => submit({ preventDefault() {} })}
        onKeyDown={(e) => { if (e.key === "Escape") { setOpen(false); setTitle(""); } }}
        placeholder="عنوان وظیفه…"
        className="block w-full bg-background text-foreground rounded-lg px-2 py-2 text-base sm:text-xs outline-none shadow-inset focus:ring-2 focus:ring-primary/30" />
      <div className="flex gap-1">
        <button type="submit" disabled={saving || !title.trim()} className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-[11px] font-semibold btn-press disabled:opacity-50">{saving ? "…" : "افزودن"}</button>
        <button type="button" onClick={() => { setOpen(false); setTitle(""); }} className="h-9 px-3 rounded-lg neu-raised text-foreground text-[11px] btn-press">انصراف</button>
      </div>
    </form>
  );
}

function Column({ col, ids, byId, collapsed, onToggle, onOpen, onQuickCreate, addOpen, setAddOpen }) {
  const { setNodeRef, isOver } = useDroppable({ id: COL_PREFIX + col.id });
  if (collapsed) {
    return (
      <section ref={setNodeRef} dir="rtl" className={`kb-col kb-col-collapsed ${isOver ? "is-over" : ""}`}>
        <button type="button" onClick={onToggle} className="kb-collapsed-btn btn-press" aria-label={`باز کردن ستون ${col.label}`}>
          <ChevronsLeft className="w-4 h-4 text-muted-foreground" />
          <span className={`w-2 h-2 rounded-full ${col.bar}`} />
          <span className="kb-vertical text-xs font-bold">{col.label}</span>
          <span className="text-[10px] font-semibold tabular-nums bg-muted rounded-full px-1.5 py-0.5">{fa(ids.length)}</span>
        </button>
      </section>
    );
  }
  return (
    <section className="kb-col" dir="rtl">
      <header className="kb-col-head">
        <span className={`w-2 h-2 rounded-full shrink-0 ${col.bar}`} />
        <h2 className="text-sm font-bold text-foreground truncate">{col.label}</h2>
        <span className="text-[11px] font-semibold tabular-nums bg-muted text-muted-foreground min-w-6 h-6 rounded-full inline-flex items-center justify-center px-1.5">{fa(ids.length)}</span>
        <span className="flex-1" />
        <button type="button" onClick={() => setAddOpen(true)} className="kb-icon-btn btn-press" aria-label={`افزودن به ${col.label}`}><Plus className="w-4 h-4" /></button>
        <button type="button" onClick={onToggle} className="kb-icon-btn btn-press" aria-label={`جمع کردن ستون ${col.label}`}><ChevronsRight className="w-4 h-4" /></button>
      </header>
      <div ref={setNodeRef} className={`kb-list ${isOver ? "is-over" : ""}`}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {ids.map((id) => byId.get(id) && <MemoSortableCard key={id} task={byId.get(id)} onOpen={onOpen} />)}
        </SortableContext>
        {!ids.length && <div className="kb-empty">کارتی را اینجا رها کنید</div>}
        <QuickAdd columnId={col.id} onCreate={onQuickCreate} open={addOpen} setOpen={setAddOpen} />
      </div>
    </section>
  );
}

export default function TaskBoard({ tasks, onMove, onQuickCreate }) {
  const { user } = useAuth();
  const orderKey = `shatouflow:kanban-order:${user?.id || "anon"}`;
  const collapseKey = `shatouflow:kanban-collapsed:${user?.id || "anon"}`;
  const pending = useRef(new Map());
  const orderRef = useRef(lsGet(orderKey, {}));
  const [collapsed, setCollapsed] = useState(() => lsGet(collapseKey, []));
  const [columns, setColumns] = useState(() => buildColumns(tasks, pending.current, orderRef.current));
  const [activeId, setActiveId] = useState(null);
  const [peekId, setPeekId] = useState(null);
  const [addOpen, setAddOpen] = useState({});
  const columnsRef = useRef(columns);
  columnsRef.current = columns;
  const dragStart = useRef(null); // { col, snapshot }
  const lastOver = useRef(null);
  const justDragged = useRef(0);
  const scrollerRef = useRef(null);

  useEffect(() => {
    // start at the right edge, where the first (RTL) column lives
    const el = scrollerRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const byId = useMemo(() => new Map((tasks || []).map((t) => [String(t.id), t])), [tasks]);

  useEffect(() => {
    if (activeId) return;
    for (const [id, st] of [...pending.current]) {
      const t = byId.get(id);
      if (!t || t.status === st) pending.current.delete(id);
    }
    setColumns(buildColumns(tasks, pending.current, orderRef.current));
  }, [tasks, activeId, byId]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findCol = (id) => {
    if (id == null) return null;
    const s = String(id);
    if (s.startsWith(COL_PREFIX)) return s.slice(COL_PREFIX.length);
    return COL_IDS.find((c) => columnsRef.current[c].includes(s)) || null;
  };

  const collision = useCallback((args) => {
    const hits = pointerWithin(args);
    const list = hits.length ? hits : rectIntersection(args);
    let overId = getFirstCollision(list, "id");
    if (overId != null) {
      const s = String(overId);
      if (s.startsWith(COL_PREFIX)) {
        const ids = columnsRef.current[s.slice(COL_PREFIX.length)] || [];
        if (ids.length) {
          const inner = closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => ids.includes(String(c.id))) });
          if (inner.length) overId = inner[0].id;
        }
      }
      lastOver.current = overId;
      return [{ id: overId }];
    }
    return lastOver.current ? [{ id: lastOver.current }] : [];
  }, []);

  const persistOrder = (cols) => {
    orderRef.current = { ...orderRef.current, ...cols };
    lsSet(orderKey, orderRef.current);
  };

  const onDragStart = ({ active }) => {
    const id = String(active.id);
    dragStart.current = { col: findCol(id), snapshot: columnsRef.current };
    setActiveId(id);
    document.body.classList.add("kb-dragging");
    if (window.navigator?.vibrate) window.navigator.vibrate(8);
  };

  const onDragOver = ({ active, over }) => {
    if (!over) return;
    const from = findCol(active.id);
    const to = findCol(over.id);
    if (!from || !to || from === to) return;
    setColumns((prev) => {
      const a = String(active.id);
      const fromList = prev[from].filter((x) => x !== a);
      const toList = [...prev[to]];
      const overIdx = toList.indexOf(String(over.id));
      const below = over.rect && active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
      const at = overIdx >= 0 ? overIdx + (below ? 1 : 0) : toList.length;
      toList.splice(at, 0, a);
      return { ...prev, [from]: fromList, [to]: toList };
    });
  };

  const finish = () => {
    setActiveId(null);
    lastOver.current = null;
    justDragged.current = Date.now();
    document.body.classList.remove("kb-dragging");
  };

  const onDragCancel = () => {
    if (dragStart.current) setColumns(dragStart.current.snapshot);
    finish();
  };

  const onDragEnd = ({ active, over }) => {
    const id = String(active.id);
    const start = dragStart.current;
    if (!over || !start) { onDragCancel(); return; }
    const to = findCol(over.id) || findCol(id);
    let next = columnsRef.current;
    const list = next[to];
    const oldIdx = list.indexOf(id);
    const newIdx = list.indexOf(String(over.id));
    if (oldIdx >= 0 && newIdx >= 0 && oldIdx !== newIdx) {
      next = { ...next, [to]: arrayMove(list, oldIdx, newIdx) };
    }
    setColumns(next);
    persistOrder({ [to]: next[to], ...(start.col !== to ? { [start.col]: next[start.col] } : {}) });
    finish();
    const task = byId.get(id);
    if (!task || start.col === to) return;
    pending.current.set(id, to);
    const p = onMove?.(task, to);
    if (p && typeof p.then === "function") {
      p.catch(() => {
        pending.current.delete(id);
        setColumns(start.snapshot);
      });
    }
  };

  const toggle = (id) => setCollapsed((prev) => {
    const n = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    lsSet(collapseKey, n);
    return n;
  });

  const openPeek = useCallback((task) => {
    if (Date.now() - justDragged.current < 250) return;
    setPeekId(String(task.id));
  }, []);

  const activeTask = activeId ? byId.get(activeId) : null;
  const peekTask = peekId ? byId.get(peekId) : null;

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        autoScroll={{ threshold: { x: 0.15, y: 0.15 }, acceleration: 14, canScroll: (el) => !!el?.classList?.contains("kb-scroller") }}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        {/* The scroller is LTR with columns in reverse order (so "در صف" stays on the
            right): dnd-kit auto-scroll does not handle RTL negative scrollLeft. */}
        <div ref={scrollerRef} className={`kb-scroller ${activeId ? "is-dragging" : ""}`} dir="ltr">
          <div className="kb-row">
            {[...BOARD_COLUMNS].reverse().map((col) => (
              <Column
                key={col.id}
                col={col}
                ids={columns[col.id] || []}
                byId={byId}
                collapsed={collapsed.includes(col.id)}
                onToggle={() => toggle(col.id)}
                onOpen={openPeek}
                onQuickCreate={onQuickCreate}
                addOpen={!!addOpen[col.id]}
                setAddOpen={(v) => setAddOpen((p) => ({ ...p, [col.id]: v }))}
              />
            ))}
          </div>
        </div>
        <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
          {activeTask ? <CardBody task={activeTask} overlay /> : null}
        </DragOverlay>
      </DndContext>
      <TaskPeekPanel task={peekTask} open={!!peekTask} onClose={() => setPeekId(null)} onMove={onMove} />
    </>
  );
}
