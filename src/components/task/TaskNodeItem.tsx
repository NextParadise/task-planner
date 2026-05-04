import { useState, useEffect, useRef } from 'react';
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useTaskStore } from '@/store/taskStore';
import type { TaskTreeNode } from '@/utils/treeHelper';
import { countTaskStats, getVisibleNodeIds } from '@/utils/treeHelper';
import { ScheduleBadge } from './ScheduleBadge';

interface TaskNodeItemProps {
  node: TaskTreeNode;
  depth: number;
  isRoot: boolean;
}

const statusColor: Record<string, string> = {
  todo: 'bg-slate-300',
  doing: 'bg-blue-500 animate-pulse',
  done: 'bg-green-500',
  paused: 'bg-amber-400',
};

export function TaskNodeItem({ node, depth, isRoot }: TaskNodeItemProps) {
  const {
    tree,
    expandedIds,
    editingId,
    selectedTaskId,
    toggleExpand,
    addChildTask,
    addSiblingTask,
    updateTaskTitle,
    deleteTask,
    setEditingId,
    selectTask,
  } = useTaskStore();

  const hasChildren = node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isEditing = editingId === node.id;
  const isSelected = selectedTaskId === node.id;

  const [editTitle, setEditTitle] = useState(node.title);
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (isSelected && !isEditing && rowRef.current) {
      rowRef.current.focus();
    }
  }, [isSelected, isEditing]);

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

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') handleCancel();
  };

  const handleRowKeyDown = (e: React.KeyboardEvent) => {
    if (isEditing) return;

    switch (e.key) {
      case 'Enter': {
        e.preventDefault();
        addSiblingTask(node.id);
        break;
      }
      case 'Tab': {
        e.preventDefault();
        addChildTask(node.id);
        break;
      }
      case 'Delete':
      case 'Backspace': {
        if (isRoot) return;
        e.preventDefault();
        deleteTask(node.id);
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        const visible = getVisibleNodeIds(tree, expandedIds);
        const idx = visible.indexOf(node.id);
        if (idx > 0) selectTask(visible[idx - 1]);
        break;
      }
      case 'ArrowDown': {
        e.preventDefault();
        const visible = getVisibleNodeIds(tree, expandedIds);
        const idx = visible.indexOf(node.id);
        if (idx < visible.length - 1) selectTask(visible[idx + 1]);
        break;
      }
      case ' ': {
        if (!hasChildren) return;
        e.preventDefault();
        toggleExpand(node.id);
        break;
      }
      default:
        return;
    }
  };

  const stats = hasChildren ? countTaskStats(node.children) : null;

  return (
    <div
      ref={rowRef}
      tabIndex={0}
      className={cn(
        'group flex items-center gap-1 rounded-md py-1.5 pr-2 outline-none transition-colors hover:bg-slate-100',
        isSelected && 'border-l-2 border-blue-500 bg-blue-50',
        !isSelected && 'border-l-2 border-transparent',
      )}
      style={{ paddingLeft: `${depth * 24 + 8}px` }}
      onClick={() => selectTask(node.id)}
      onKeyDown={handleRowKeyDown}
    >
      {/* 折叠箭头 */}
      <button
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded transition-transform',
          hasChildren ? 'text-slate-400 hover:text-slate-600' : 'invisible'
        )}
        onClick={(e) => {
          e.stopPropagation();
          toggleExpand(node.id);
        }}
        tabIndex={-1}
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
          onKeyDown={handleInputKeyDown}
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

      {/* 完成度标记（仅父节点） */}
      {stats && stats.total > 0 && (
        <span className="shrink-0 text-xs text-slate-400">
          {stats.done}/{stats.total}
        </span>
      )}

      {/* 排期状态小标 */}
      <ScheduleBadge task={node} />

      {/* 操作按钮（hover 显示） */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-blue-600"
          title="添加子任务 (Tab)"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation();
            addChildTask(node.id);
          }}
        >
          <Plus size={14} />
        </button>
        {!isRoot && (
          <button
            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-red-500"
            title="删除 (Delete)"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              deleteTask(node.id);
            }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
