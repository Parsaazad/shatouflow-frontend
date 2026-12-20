import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

// شمارش پیام‌های خوانده‌نشده هر وظیفه برای کاربر جاری
export function useUnreadComments(user, tasks) {
  const { data: readStates = [] } = useQuery({
    queryKey: ["readStates", user?.id],
    queryFn: () => base44.entities.TaskReadState.filter({ user_id: user.id }, "-created_date", 500),
    enabled: !!user,
  });

  return useMemo(() => {
    const readMap = new Map(readStates.map(r => [r.task_id, r.last_read_at]));
    const unread = {};
    (tasks || []).forEach(t => {
      const lastRead = readMap.get(t.id);
      const count = (t.comments || []).filter(c =>
        !c.is_reaction &&
        c.user_id !== user?.id &&
        (!lastRead || new Date(c.created_at) > new Date(lastRead))
      ).length;
      if (count > 0) unread[t.id] = count;
    });
    return unread;
  }, [readStates, tasks, user?.id]);
}