import { useState, useEffect, useRef } from 'react';
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useTaskStore } from '@/store/taskStore';
import type { TaskTreeNode } from '@/utils/treeHelper';
import { countTaskStats } from '@/utils/treeHelper';

interface TaskNodeItemProps {
  node: TaskTreeNode;
  depth: number;
  isRoot: boolean;
}

const statusColor: Record<string, string> = {
  todo: 'bg-slate-300',
  doing: 'bg-blue-500',
  done: 'bg-green-500',
  paused: 'bg-yellow-500',
};

export function TaskNodeItem({ node, depth, isRoot }: TaskNodeItemProps) {
  const {
    expandedIds,
    editingId,
    toggleExpand,
    addChildTask,
    updateTaskTitle,
    deleteTask,
    setEditingId,
  } = useTaskStore();

  const hasChildren = node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isEditing = editingId === node.id;

  const [editTitle, setEditTitle] = useState(node.title);
  const inputRef = useRef<HTMLInputElement>(null);

  // 进入编辑模式时聚焦并全选
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== node.title) {
      updateTaskTitle(node.id, trimmed);
    } else {
      setEditingId(null);
    }
    setEditTitle(node.title);
  };

  const handleCancel = () => {
    setEditTitle(node.title);
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') handleCancel();
  };

  // 完成度统计（仅父节点）
  const stats = hasChildren ? countTaskStats(node.children) : null;

  return (
    <div
      className={cn(
        'group flex items-center gap-1 rounded-md py-1.5 pr-2 transition-colors hover:bg-slate-100',
      )}
      style={{ paddingLeft: `${depth * 24 + 8}px` }}
    >
      {/* 折叠箭头 */}
      <button
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded transition-transform',
          hasChildren ? 'text-slate-400 hover:text-slate-600' : 'invisible'
        )}
        onClick={() => toggleExpand(node.id)}
      >
        <ChevronRight
          size={14}
          className={cn(
            'transition-transform',
            isExpanded && 'rotate-90'
          )}
        />
      </button>

      {/* 状态色圆点 */}
      <span
        className={cn(
          'h-2.5 w-2.5 shrink-0 rounded-full',
          statusColor[node.status]
        )}
      />

      {/* 标题 */}
      {isEditing ? (
        <input
          ref={inputRef}
          className="min-w-0 flex-1 rounded border border-blue-400 bg-white px-1.5 py-0.5 text-sm outline-none"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleSave}
        />
      ) : (
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-sm text-slate-700',
            node.status === 'done' && 'text-slate-400 line-through'
          )}
          onDoubleClick={() => {
            setEditTitle(node.title);
            setEditingId(node.id);
          }}
        >
          {node.title}
        </span>
      )}

      {/* 完成度标记 */}
      {stats && stats.total > 0 && (
        <span className="shrink-0 text-xs text-slate-400">
          {stats.done}/{stats.total}
        </span>
      )}

      {/* 操作按钮（hover 显示） */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-blue-600"
          title="添加子任务"
          onClick={() => addChildTask(node.id)}
        >
          <Plus size={14} />
        </button>
        {!isRoot && (
          <button
            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-red-500"
            title="删除"
            onClick={() => deleteTask(node.id)}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
