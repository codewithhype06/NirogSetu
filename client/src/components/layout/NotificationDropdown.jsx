import { useState, useRef, useEffect } from 'react';
import { Bell, CalendarCheck, CalendarX, Clock, FileText, FlaskConical, CheckCheck, Sparkles } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { cn } from '../../utils/cn';

const TYPE_ICON = {
  appointment: CalendarCheck,
  cancelled: CalendarX,
  queue: Clock,
  prescription: FileText,
  report: FlaskConical,
  followup: Sparkles,
};

export function NotificationDropdown() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppData();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#1E293B] hover:bg-slate-50 cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h4 className="text-sm font-semibold text-[#16324F]">Notifications</h4>
              <p className="text-[11px] text-[#64748B]">{unreadCount} unread updates</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.map((item) => {
              const Icon = TYPE_ICON[item.type] || Bell;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => markNotificationRead(item.id)}
                  className={cn(
                    'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 cursor-pointer',
                    !item.read && 'bg-teal-50/40'
                  )}
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-[#16324F]">{item.title}</p>
                      {!item.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#0D9488]" />}
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B] line-clamp-2">{item.message}</p>
                    <p className="mt-1 text-[10px] font-medium text-slate-400">{item.timestamp}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
