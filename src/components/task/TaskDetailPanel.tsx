import { useState, useEffect } from 'react';
import { useTaskStore } from '@/store/taskStore';
import { Select } from '@/components/ui/Select';
import { findNodeInTree, countTaskStats } from '@/utils/treeHelper';
import type { TaskStatus } from '@/types';

const statusOptions = [
  { value: 'todo', label: '待办', color: '#cbd5e1' },
  { value: 'doing', label: '进行中', color: '#3b82f6' },
  { value: 'done', label: '已完成', color: '#22c55e' },
  { value: 'paused', label: '暂停', color: '#f59e0b' },
];

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export function TaskDetailPanel() {
  const { tree, selectedTaskId, updateTaskField } = useTaskStore();

  const node = selectedTaskId ? findNodeInTree(tree, selectedTaskId) : null;

  const [localTitle, setLocalTitle] = useState('');
  const [localDesc, setLocalDesc] = useState('');

  // 仅切换选中节点时重置本地 state，避免 store 刷新冲掉输入
  useEffect(() => {
    if (node) {
      setLocalTitle(node.title);
      setLocalDesc(node.description ?? '');
    }
  }, [selectedTaskId]);

  if (!node) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-sm text-slate-400">
          请从左侧选择一个任务
        </p>
      </div>
    );
  }

  const commitTitle = () => {
    const trimmed = localTitle.trim();
    if (!trimmed) {
      setLocalTitle(node.title);
      return;
    }
    if (trimmed !== node.title) {
      updateTaskField(node.id, { title: trimmed });
    }
  };

  const commitDesc = () => {
    const val = localDesc.trim();
    if (val !== (node.description ?? '')) {
      updateTaskField(node.id, { description: val || undefined });
    }
  };

  const handleStatusChange = (value: string) => {
    updateTaskField(node.id, { status: value as TaskStatus });
  };

  const hasChildren = node.children.length > 0;
  const stats = hasChildren ? countTaskStats(node.children) : null;
  const percent =
    stats && stats.total > 0
      ? Math.round((stats.done / stats.total) * 100)
      : 0;

  return (
    <div className="h-full overflow-auto p-4">
      {/* 标题 */}
      <input
        className="w-full border-none bg-transparent text-lg font-semibold text-slate-800 outline-none placeholder:text-slate-300"
        value={localTitle}
        onChange={(e) => setLocalTitle(e.target.value)}
        onBlur={commitTitle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.currentTarget.blur();
          }
          if (e.key === 'Escape') {
            setLocalTitle(node.title);
            e.currentTarget.blur();
          }
        }}
        placeholder="任务标题"
      />

      {/* 时间信息 */}
      <div className="mt-2 space-y-0.5 text-xs text-slate-400">
        <p>创建于 {dateFormatter.format(node.createdAt)}</p>
        <p>更新于 {dateFormatter.format(node.updatedAt)}</p>
      </div>

      {/* 状态 */}
      <section className="mt-4 border-t border-slate-200 pt-4">
        <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          状态
        </h4>
        <Select
          value={node.status}
          onChange={handleStatusChange}
          options={statusOptions}
        />
      </section>

      {/* 描述 */}
      <section className="mt-4 border-t border-slate-200 pt-4">
        <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          描述
        </h4>
        <textarea
          className="w-full resize-none rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          rows={Math.max(3, Math.min(10, localDesc.split('\n').length + 1))}
          placeholder="添加描述…"
          value={localDesc}
          onChange={(e) => setLocalDesc(e.target.value)}
          onBlur={commitDesc}
        />
      </section>

      {/* 完成度（仅父节点） */}
      {stats && stats.total > 0 && (
        <section className="mt-4 border-t border-slate-200 pt-4">
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            完成度
          </h4>
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-green-500 transition-all"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="shrink-0 text-sm text-slate-600">
              {stats.done}/{stats.total} ({percent}%)
            </span>
          </div>
        </section>
      )}

      {/* 关联资源占位 */}
      <section className="mt-4 border-t border-slate-200 pt-4">
        <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          关联资源
        </h4>
        <p className="text-sm text-slate-400">切片4 实现</p>
      </section>

      {/* 时间安排占位 */}
      <section className="mt-4 border-t border-slate-200 pt-4">
        <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          时间安排
        </h4>
        <p className="text-sm text-slate-400">切片5 实现</p>
      </section>
    </div>
  );
}
