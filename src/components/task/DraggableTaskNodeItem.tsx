import { useState, useEffect, useRef } from 'react';
import { GripVertical, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { cn } from '@/utils/cn';
import { useTaskStore } from '@/store/taskStore';
import { hasDraggedResource, getDraggedResourceId } from '@/utils/resourceDragHelper';
import type { TaskTreeNode } from '@/utils/treeHelper';
import { countTaskStats } from '@/utils/treeHelper';
import { ScheduleBadge } from './ScheduleBadge';

interface Props {
  node: TaskTreeNode;
  depth: number;
  isRoot: boolean;
  activeId: string | null;
  overId: string | null;
  isInvalid: boolean;
}

const statusColor: Record<string, string> = {
  todo: 'bg-slate-300',
  doing: 'bg-blue-500 animate-pulse',
  done: 'bg-green-500',
  paused: 'bg-amber-400',
};

function DropLine({ active, invalid, label }: {
  active: boolean; invalid?: boolean; label?: string;
}) {
  if (!active) return <div className="h-1" />;
  const color = invalid ? 'bg-red-500' : 'bg-blue-500';
  const labelBg = invalid ? 'bg-red-600' : 'bg-blue-600';
  return (
    <div className="relative h-2">
      <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center">
        <div className={cn('h-2 w-2 rounded-full', color)} />
        <div className={cn('h-0.5 flex-1', color)} />
        {label && (
          <span className={cn('ml-2 rounded px-2 py-0.5 text-xs text-white shadow', labelBg)}>
            {label}
          </span>
        )}
      </div>
    </div>
  );
}

export function DraggableTaskNodeItem({ node, depth, isRoot, activeId, overId, isInvalid }: Props) {
  const {
    expandedIds, editingId, selectedTaskId,
    toggleExpand, addChildTask, updateTaskTitle,
    deleteTask, setEditingId, selectTask,
  } = useTaskStore();

  const { attributes, listeners, setNodeRef: setDragRef, setActivatorNodeRef } =
    useDraggable({ id: `drag:${node.id}`, data: { taskId: node.id } });

  const { setNodeRef: setTopRef } = useDroppable({ id: `task:${node.id}:top` });
  const { setNodeRef: setBodyRef } = useDroppable({ id: `task:${node.id}:body` });
  const { setNodeRef: setBottomRef } = useDroppable({ id: `task:${node.id}:bottom` });

  const hasChildren = node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isEditing = editingId === node.id;
  const isSelected = selectedTaskId === node.id;
  const isDragging = activeId === `drag:${node.id}`;

  const topActive = overId === `task:${node.id}:top`;
  const bodyActive = overId === `task:${node.id}:body`;
  const bottomActive = overId === `task:${node.id}:bottom`;

  const [editTitle, setEditTitle] = useState(node.title);
  const [resDragOver, setResDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== node.title) updateTaskTitle(node.id, trimmed);
    else setEditingId(null);
    setEditTitle(node.title);
  };

  const stats = hasChildren ? countTaskStats(node.children) : null;

  return (
    <div className={cn(isDragging && 'opacity-30')}>
      {/* top drop zone */}
      <div ref={setTopRef} className="h-1">
        <DropLine
          active={topActive && !!activeId}
          invalid={topActive && isInvalid}
          label={topActive ? (isInvalid ? '不能移动到这里' : '插入到此任务之前') : undefined}
        />
      </div>

      {/* body drop zone + 节点主体 */}
      <div
        ref={setBodyRef}
        className={cn(
          'group flex items-center gap-1 rounded-md py-1.5 pr-2 outline-none transition-colors',
          !bodyActive && !resDragOver && !isSelected && 'border-l-2 border-transparent hover:bg-slate-100',
          !bodyActive && !resDragOver && isSelected && 'border-l-2 border-blue-500 bg-blue-50',
          bodyActive && !isInvalid && 'border-l-2 border-blue-400 bg-blue-50 ring-2 ring-blue-300',
          bodyActive && isInvalid && 'border-l-2 border-red-400 bg-red-50 ring-2 ring-red-300',
          resDragOver && 'border-l-2 border-emerald-400 bg-emerald-50 ring-2 ring-emerald-300',
        )}
        style={{ paddingLeft: `${depth * 24 + 8}px` }}
        onClick={() => { if (!activeId) selectTask(node.id); }}
        onDragOver={(e) => { if (hasDraggedResource(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setResDragOver(true); } }}
        onDragLeave={() => setResDragOver(false)}
        onDrop={(e) => {
          setResDragOver(false);
          const rid = getDraggedResourceId(e);
          if (rid) { e.preventDefault(); useTaskStore.getState().linkResource(node.id, rid); }
        }}
      >
        {/* 拖拽 handle */}
        <button
          ref={(el) => { setDragRef(el); setActivatorNodeRef(el); }}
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

        <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', statusColor[node.status])} />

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
            onDoubleClick={() => { if (!activeId) { setEditTitle(node.title); setEditingId(node.id); } }}
          >
            {node.title}
          </span>
        )}

        {stats && stats.total > 0 && (
          <span className="shrink-0 text-xs text-slate-400">{stats.done}/{stats.total}</span>
        )}
        <ScheduleBadge task={node} />

        {/* body 提示标签 */}
        {bodyActive && (
          <span className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-xs text-white',
            isInvalid ? 'bg-red-600' : 'bg-blue-600'
          )}>
            {isInvalid ? '不能移动到这里' : '作为子任务'}
          </span>
        )}

        {/* 操作按钮 */}
        {!activeId && (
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
        )}
      </div>

      {/* bottom drop zone */}
      <div ref={setBottomRef} className="h-1">
        <DropLine
          active={bottomActive && !!activeId}
          invalid={bottomActive && isInvalid}
          label={bottomActive ? (isInvalid ? '不能移动到这里' : '插入到此任务之后') : undefined}
        />
      </div>
    </div>
  );
}
