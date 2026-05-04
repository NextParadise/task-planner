import type { TaskNode } from '@/types';

/** 格式化日期时间，无值返回 "未设置" */
export function formatDateTime(timestamp?: number): string {
  if (timestamp === undefined) return '未设置';
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${day} ${h}:${min}`;
}

/** 格式化日期（不含时间） */
export function formatDate(timestamp?: number): string {
  if (timestamp === undefined) return '未设置';
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}

/** 格式化时长（分钟） */
export function formatDuration(minutes?: number): string {
  if (minutes === undefined || minutes === null) return '未估算';
  if (minutes < 60) return `${minutes} 分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分钟`;
}

/** 时间戳转 input[type=datetime-local] 的值，使用本地时区 */
export function toDatetimeLocalValue(timestamp?: number): string {
  if (timestamp === undefined) return '';
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${h}:${min}`;
}

/** datetime-local 值转时间戳，空字符串返回 undefined */
export function fromDatetimeLocalValue(value: string): number | undefined {
  if (!value) return undefined;
  return new Date(value).getTime();
}

/** 任务是否已逾期 */
export function isOverdue(task: TaskNode): boolean {
  const endAt = task.schedule?.endAt;
  return !!endAt && task.status !== 'done' && endAt < Date.now();
}

/** 任务是否即将截止（默认 24 小时内） */
export function isDueSoon(task: TaskNode, withinHours = 24): boolean {
  const endAt = task.schedule?.endAt;
  if (!endAt || task.status === 'done') return false;
  const now = Date.now();
  return endAt > now && endAt <= now + withinHours * 60 * 60 * 1000;
}

/** 获取排期标签文字 */
export function getScheduleLabel(task: TaskNode): string {
  const endAt = task.schedule?.endAt;
  if (!endAt) return '未排期';
  if (task.status === 'done') return '已完成';

  const now = new Date();
  const end = new Date(endAt);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const diffDays = Math.floor(
    (endDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)
  );

  if (endAt < Date.now()) return '已逾期';
  if (diffDays === 0) return '今日截止';
  if (diffDays === 1) return '明日截止';
  return `${formatDate(endAt)} 截止`;
}
