import { useState } from 'react';
import { Bell, Clock, AlertTriangle, ChevronDown } from 'lucide-react';
import { useTaskStore } from '@/store/taskStore';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import {
  toDatetimeLocalValue,
  fromDatetimeLocalValue,
  formatDateTime,
  isOverdue,
  isDueSoon,
  getScheduleLabel,
} from '@/utils/timeHelper';
import { findNodeInTree } from '@/utils/treeHelper';

const QUICK_DURATIONS = [15, 30, 60, 120];

export function ScheduleSection() {
  const { tree, selectedTaskId, updateTaskSchedule } = useTaskStore();
  const node = selectedTaskId ? findNodeInTree(tree, selectedTaskId) : null;
  const [showMore, setShowMore] = useState(false);

  if (!node) return null;

  const schedule = node.schedule ?? {};

  const setField = (field: string, value: number | undefined) => {
    updateTaskSchedule(node.id, { [field]: value });
  };

  const handleDateChange = (field: string, value: string) => {
    setField(field, fromDatetimeLocalValue(value));
  };

  const handleQuickReminder = () => {
    setField('reminderAt', Date.now() + 10000);
  };

  const overdue = isOverdue(node);
  const dueSoon = isDueSoon(node);
  const label = getScheduleLabel(node);
  const reminderPast =
    schedule.reminderAt !== undefined && schedule.reminderAt < Date.now();
  const endBeforeStart =
    schedule.startAt !== undefined &&
    schedule.endAt !== undefined &&
    schedule.endAt < schedule.startAt;

  return (
    <section className="mt-4 border-t border-slate-200 pt-4">
      <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
        时间提醒
      </h4>

      {/* 状态标签 */}
      {schedule.endAt !== undefined && (
        <div className="mb-3">
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
              overdue
                ? 'bg-red-100 text-red-700'
                : dueSoon
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Clock size={10} className="mr-1 inline" />
            {label}
          </span>
        </div>
      )}

      <div className="space-y-3">
        {/* 截止时间 */}
        <div>
          <label className="mb-1 block text-xs text-slate-500">截止时间</label>
          <div className="flex gap-1">
            <input
              type="datetime-local"
              className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/20"
              value={toDatetimeLocalValue(schedule.endAt)}
              onChange={(e) => handleDateChange('endAt', e.target.value)}
            />
            {schedule.endAt !== undefined && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setField('endAt', undefined)}
              >
                清除
              </Button>
            )}
          </div>
          {endBeforeStart && (
            <p className="mt-1 text-xs text-red-500">
              <AlertTriangle size={10} className="mr-0.5 inline" />
              截止时间早于开始时间
            </p>
          )}
        </div>

        {/* 提醒时间 */}
        <div>
          <label className="mb-1 block text-xs text-slate-500">
            <Bell size={10} className="mr-0.5 inline" />
            提醒时间
          </label>
          <div className="flex gap-1">
            <input
              type="datetime-local"
              className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/20"
              value={toDatetimeLocalValue(schedule.reminderAt)}
              onChange={(e) => handleDateChange('reminderAt', e.target.value)}
            />
            {schedule.reminderAt !== undefined && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setField('reminderAt', undefined)}
              >
                清除
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={handleQuickReminder}>
              10秒后
            </Button>
          </div>
          {reminderPast && (
            <p className="mt-1 text-xs text-amber-500">
              提醒时间已过，将不会再次提醒
            </p>
          )}
          {schedule.reminderAt !== undefined && !reminderPast && (
            <p className="mt-1 text-xs text-slate-400">
              将于 {formatDateTime(schedule.reminderAt)} 提醒
            </p>
          )}
        </div>

        {/* 折叠：更多排期选项 */}
        <button
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600"
          onClick={() => setShowMore(!showMore)}
        >
          <ChevronDown
            size={12}
            className={cn('transition-transform', showMore && 'rotate-180')}
          />
          更多排期选项
        </button>

        {showMore && (
          <>
            {/* 开始时间 */}
            <div>
              <label className="mb-1 block text-xs text-slate-500">
                开始时间
              </label>
              <div className="flex gap-1">
                <input
                  type="datetime-local"
                  className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/20"
                  value={toDatetimeLocalValue(schedule.startAt)}
                  onChange={(e) => handleDateChange('startAt', e.target.value)}
                />
                {schedule.startAt !== undefined && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setField('startAt', undefined)}
                  >
                    清除
                  </Button>
                )}
              </div>
            </div>

            {/* 预估耗时 */}
            <div>
              <label className="mb-1 block text-xs text-slate-500">
                预估耗时
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/20"
                  value={schedule.estimatedMinutes ?? ''}
                  onChange={() => {}}
                  onBlur={(e) => {
                    const v = parseInt(e.target.value);
                    setField('estimatedMinutes', isNaN(v) ? undefined : v);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                  }}
                  placeholder="分钟"
                />
                <span className="text-xs text-slate-400">分钟</span>
              </div>
              <div className="mt-1.5 flex gap-1">
                {QUICK_DURATIONS.map((m) => (
                  <Button
                    key={m}
                    variant={
                      schedule.estimatedMinutes === m ? 'primary' : 'secondary'
                    }
                    size="sm"
                    onClick={() => setField('estimatedMinutes', m)}
                    className="text-xs"
                  >
                    {m >= 60 ? `${m / 60}h` : `${m}m`}
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
