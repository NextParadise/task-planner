import { useState } from 'react';
import { GripVertical, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { cn } from '@/utils/cn';
import { useTaskStore } from '@/store/taskStore';
import type { TaskTreeNode } from '@/utils/treeHelper';
import { countTaskStats } from '@/utils/treeHelper';
import { ScheduleBadge } from './ScheduleBadge';
import { useEffect, useRef } from 'react';

interface Props {
  node: TaskTreeNode;
  depth: number;
  isRoot: boolean;
  activeId: string | null;
}

const statusColor: Record<string, string> = {
  todo: 'bg-slate-300',
  doing: 'bg-blue-500 animate-pulse',
  done: 'bg-green-500',
  paused: 'bg-amber-400',
};

export function DraggableTaskNodeItem({ node, depth, isRoot, activeId }: Props) {
  const {
    expandedIds, editingId, selectedTaskId,
    toggleExpand, addChildTask, updateTaskTitle,
    deleteTask, setEditingId, selectTask,
  } = useTaskStore();

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } =
    useSortable({ id: node.id, data: { type: 'task', node } });

  const hasChildren = node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isEditing = editingId === node.id;
  const isSelected = selectedTaskId === node.id;
  const isBeingDragged = activeId === node.id;

  const [editTitle, setEditTitle] = useState(node.title);
  const inputRef = useRef<HTMLInputElement>(null);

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

  const stats = hasChildren ? countTaskStats(node.children) : null;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'group flex items-center gap-1 rounded-md py-1.5 pr-2 outline-none transition-colors hover:bg-slate-100',
        isSelected && 'border-l-2 border-blue-500 bg-blue-50',
        !isSelected && 'border-l-2 border-transparent',
        isDragging && 'opacity-40',
        isBeingDragged && 'ring-2 ring-blue-300',
      )}
      style={{ paddingLeft: `${depth * 24 + 8}px` }}
      onClick={() => selectTask(node.id)}
    >
      {/* 拖拽 handle */}
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        className="flex h-5 w-4 shrink-0 cursor-grab items-center justify-center text-slate-300 hover:text-slate-500 active:cursor-grabbing"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical size={12} />
      </button>

      {/* 折叠箭头 */}
      <button
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded',
          hasChildren ? 'text-slate-400 hover:text-slate-600' : 'invisible'
        )}
        onClick={(e) => { e.stopPropagation(); toggleExpand(node.id); }}
        tabIndex={-1}
      >
        <ChevronRight size={14} className={cn('transition-transform', isExpanded && 'rotate-90')} />
      </button>

      {/* 状态色圆点 */}
      <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', statusColor[node.status])} />

      {/* 标题 */}
      {isEditing ? (
        <input
          ref={inputRef}
          className="min-w-0 flex-1 rounded border border-blue-400 bg-white px-1.5 py-0.5 text-sm outline-none"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') { setEditTitle(node.title); setEditingId(null); } }}
          onBlur={handleSave}
        />
      ) : (
        <span
          className={cn('min-w-0 flex-1 truncate text-sm text-slate-700', node.status === 'done' && 'text-slate-400 line-through')}
          onDoubleClick={() => { setEditTitle(node.title); setEditingId(node.id); }}
        >
          {node.title}
        </span>
      )}

      {stats && stats.total > 0 && (
        <span className="shrink-0 text-xs text-slate-400">{stats.done}/{stats.total}</span>
      )}
      <ScheduleBadge task={node} />

      {/* 操作按钮 */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-blue-600"
          tabIndex={-1}
          onClick={(e) => { e.stopPropagation(); addChildTask(node.id); }}
        >
          <Plus size={14} />
        </button>
        {!isRoot && (
          <button
            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-red-500"
            tabIndex={-1}
            onClick={(e) => { e.stopPropagation(); deleteTask(node.id); }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
