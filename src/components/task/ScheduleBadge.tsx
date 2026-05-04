import { Bell } from 'lucide-react';
import type { TaskNode } from '@/types';
import { isOverdue, formatDate } from '@/utils/timeHelper';

interface ScheduleBadgeProps {
  task: TaskNode;
}

export function ScheduleBadge({ task }: ScheduleBadgeProps) {
  const endAt = task.schedule?.endAt;
  const hasReminder = task.schedule?.reminderAt !== undefined;

  if (!endAt && !hasReminder) return null;
  if (task.status === 'done') return null;

  const overdue = isOverdue(task);

  // 计算截止日期相对今天的天数
  let dateLabel = '';
  let colorClass = 'text-slate-400';

  if (endAt) {
    const now = new Date();
    const end = new Date(endAt);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    const diffDays = Math.floor(
      (endDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)
    );

    if (overdue) {
      dateLabel = '逾期';
      colorClass = 'text-red-500';
    } else if (diffDays === 0) {
      dateLabel = '今日';
      colorClass = 'text-blue-500';
    } else if (diffDays === 1) {
      dateLabel = '明日';
      colorClass = 'text-purple-500';
    } else {
      dateLabel = formatDate(endAt).slice(5); // MM/DD
      colorClass = 'text-slate-400';
    }
  }

  return (
    <span className={`inline-flex shrink-0 items-center gap-0.5 text-xs ${colorClass}`}>
      {dateLabel}
      {hasReminder && <Bell size={10} />}
    </span>
  );
}
