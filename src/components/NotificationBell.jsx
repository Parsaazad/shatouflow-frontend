import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Bell, BellRing, Check, CheckCheck, HelpCircle, MessageSquare, AtSign, AlertOctagon, UserCheck, FileText, Trash2 } from "lucide-react";
import { formatPersianDateTime } from "@/lib/constants";

const NOTIF_ICONS = {
  mention: AtSign,
  assignment: UserCheck,
  day_task: UserCheck,
  follow_due: BellRing,
  deadline: AlertOctagon,
  delayed: AlertOctagon,
  blocker: AlertOctagon,
  info: Bell,
  completion: Check,
  overdu: AlertOctagon,
  overdue: AlertOctagon,
  inactive_timer: AlertOctagon,
};

function getNotifIcon(n) {
  if (n.title?.includes("سؤال")) return HelpCircle;
  if (n.title?.includes("گفت‌وگو") || n.title?.includes("پیام")) return MessageSquare;
  return NOTIF_ICONS[n.type] || Bell;
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: async () => {
      return await base44.entities.Notification.filter(
        { user_id: user.id },
        "-created_date", 20
      );
    },
    enabled: !!user?.id,
    refetchInterval: 60000,
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  const markRead = async (id) => {
    await base44.entities.Notification.update(id, { read: true });
    queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] });
  };

  const markAllRead = async () => {
    const unread = notifications.filter(n => !n.read);
    await Promise.all(unread.map(n => base44.entities.Notification.update(n.id, { read: true })));
    queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] });
  };

  const handleClick = (n) => {
    markRead(n.id);
    setOpen(false);
    const target = n.link || (n.task_id ? `/tasks/${n.task_id}` : null);
    if (target) navigate(target);
  };

  const removeOne = async (event, id) => {
    event.stopPropagation();
    await base44.entities.Notification.delete(id);
    queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] });
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="relative min-h-11 min-w-11 rounded-2xl neu-raised flex items-center justify-center btn-press" aria-label="اعلان‌ها">
        {unreadCount > 0 ? <BellRing className="w-5 h-5 text-brand-orange" /> : <Bell className="w-5 h-5 text-foreground" />}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-error text-[10px] font-bold flex items-center justify-center text-white">
            {unreadCount > 9 ? "۹+" : unreadCount.toLocaleString("fa-IR")}
          </span>
        )}
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[70] bg-black/50" dir="rtl" onClick={() => setOpen(false)}>
          <div className="absolute bottom-0 left-0 right-0 bg-card text-card-foreground rounded-t-3xl max-h-[min(80dvh,36rem)] flex flex-col slide-up pb-safe shadow-lift" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2 p-4 border-b">
              <h3 className="font-bold min-w-0">اعلان‌ها {unreadCount > 0 && <span className="text-xs text-muted-foreground font-normal mr-1">({unreadCount.toLocaleString("fa-IR")} خوانده‌نشده)</span>}</h3>
              <div className="flex items-center gap-1 shrink-0">
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="min-h-11 px-2 inline-flex items-center gap-1 text-xs text-primary font-medium btn-press">
                    <CheckCheck className="w-3.5 h-3.5" /> همه خوانده شد
                  </button>
                )}
                <button onClick={() => setOpen(false)} className="min-h-11 px-2 text-muted-foreground text-sm btn-press">بستن</button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-3">
              {notifications.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">اعلانی وجود ندارد</p>
                </div>
              ) : (
                notifications.map(n => {
                  const Icon = getNotifIcon(n);
                  return (
                  <div
                    key={n.id}
                    onClick={() => handleClick(n)}
                    className={`p-3 rounded-2xl mb-2 cursor-pointer transition-colors flex gap-3 ${n.read ? "bg-muted/50" : "bg-brand-orange-50"} ${n.is_urgent ? "ring-1 ring-brand-orange/30" : ""}`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      n.is_urgent ? "bg-brand-orange/15 text-brand-orange" : n.read ? "bg-muted text-muted-foreground" : "bg-brand-blue/10 text-brand-blue"
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {n.is_urgent && <span className="w-2 h-2 rounded-full bg-brand-orange shrink-0" />}
                        <p className="font-semibold text-sm truncate">{n.title}</p>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{n.message}</p>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-[10px] text-muted-foreground/60">{formatPersianDateTime(n.created_date)}</p>
                        <div className="flex items-center">
                          {!n.read && <div className="w-2 h-2 rounded-full bg-brand-orange shrink-0" />}
                          <button
                            type="button"
                            onClick={(event) => removeOne(event, n.id)}
                            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-muted-foreground hover:text-destructive btn-press"
                            aria-label="پاک کردن اعلان"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  );
                })
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}