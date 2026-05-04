import { useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { useReminderStore } from '@/store/reminderStore';

export function ReminderToastHost() {
  const { reminderToasts, dismissToast } = useReminderStore();

  // 8 秒后自动关闭
  useEffect(() => {
    if (reminderToasts.length === 0) return;
    const timers = reminderToasts.map((toast) => {
      const age = Date.now() - toast.createdAt;
      const remaining = Math.max(0, 8000 - age);
      return window.setTimeout(() => dismissToast(toast.id), remaining);
    });
    return () => timers.forEach(window.clearTimeout);
  }, [reminderToasts, dismissToast]);

  if (reminderToasts.length === 0) return null;

  return (
    <div className="fixed right-4 top-4 z-50 flex w-80 flex-col gap-2">
      {reminderToasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
        >
          <Bell size={16} className="mt-0.5 shrink-0 text-blue-500" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-800">
              {toast.title}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{toast.message}</p>
          </div>
          <button
            onClick={() => dismissToast(toast.id)}
            className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
