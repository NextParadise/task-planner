import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Timer } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import { useFocusTimerStore } from '@/store/focusTimerStore';
import type { TaskNode } from '@/types';

interface FocusTimerSectionProps {
  task: TaskNode;
}

const modes = [
  { key: 'pomodoro' as const, label: '25m' },
  { key: 'shortBreak' as const, label: '5m' },
  { key: 'longBreak' as const, label: '15m' },
  { key: 'countdown' as const, label: '自定义' },
];

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  if (h > 0) return `${h}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

export function FocusTimerSection({ task }: FocusTimerSectionProps) {
  const store = useFocusTimerStore();
  const [customMin, setCustomMin] = useState('5');

  // 每秒 tick
  useEffect(() => {
    if (!store.running) return;
    const id = window.setInterval(() => store.tick(), 1000);
    return () => window.clearInterval(id);
  }, [store.running, store.tick]);

  // 未运行且未绑定时自动绑定当前任务
  useEffect(() => {
    if (!store.running && !store.taskId) {
      store.bindTask(task.id, task.title);
    }
  }, [task.id]);

  const isBoundToCurrent = store.taskId === task.id;

  return (
    <section className="mt-4 border-t border-slate-200 pt-4">
      <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
        <Timer size={10} className="mr-1 inline" />
        专注计时
      </h4>

      {/* 绑定信息 */}
      <div className="mb-3 flex items-center gap-2">
        {isBoundToCurrent ? (
          <span className="text-xs text-slate-500">
            当前任务：{store.taskTitle}
          </span>
        ) : store.taskId ? (
          <span className="text-xs text-amber-500">
            正在计时：{store.taskTitle}
          </span>
        ) : null}
        {!isBoundToCurrent && !store.running && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={() => store.bindTask(task.id, task.title)}
          >
            绑定当前
          </Button>
        )}
      </div>

      {/* 模式选择 */}
      <div className="mb-3 flex gap-1">
        {modes.map((m) => (
          <Button
            key={m.key}
            variant={store.mode === m.key ? 'primary' : 'secondary'}
            size="sm"
            className="flex-1 text-xs"
            onClick={() => store.setMode(m.key)}
            disabled={store.running}
          >
            {m.label}
          </Button>
        ))}
      </div>

      {/* 自定义输入 */}
      {store.mode === 'countdown' && !store.running && (
        <div className="mb-3 flex items-center gap-1.5">
          <input
            type="number"
            min={0.1}
            step={0.1}
            className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/20"
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            onBlur={() => {
              const v = parseFloat(customMin);
              if (!isNaN(v) && v > 0) store.setCustomMinutes(v);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
          <span className="text-xs text-slate-400">分钟</span>
        </div>
      )}

      {/* 倒计时显示 */}
      <div className="mb-3 text-center">
        <span
          className={cn(
            'font-mono text-3xl tabular-nums',
            store.remainingSeconds <= 0
              ? 'text-green-500'
              : store.running
                ? 'text-slate-800'
                : 'text-slate-400'
          )}
        >
          {formatTime(store.remainingSeconds)}
        </span>
      </div>

      {/* 控制按钮 */}
      <div className="flex justify-center gap-2">
        {store.running ? (
          <Button variant="secondary" size="sm" onClick={() => store.pause()}>
            <Pause size={14} className="mr-1" />
            暂停
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={() => store.start()}
            disabled={store.remainingSeconds <= 0}
          >
            <Play size={14} className="mr-1" />
            开始
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => store.reset()}>
          <RotateCcw size={14} className="mr-1" />
          重置
        </Button>
      </div>

      {/* 完成统计 */}
      {store.completedCount > 0 && (
        <p className="mt-3 text-center text-xs text-slate-400">
          本次累计完成：{store.completedCount} 次
        </p>
      )}
    </section>
  );
}
