import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronRight, Bell, Paperclip, GripVertical } from 'lucide-react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { cn } from '@/utils/cn';
import { isOverdue, isDueSoon } from '@/utils/timeHelper';
import { hasDraggedResource, getDraggedResourceId } from '@/utils/resourceDragHelper';
import { useTaskStore } from '@/store/taskStore';
import { useResourceStore } from '@/store/resourceStore';
import { MindMapNodeToolbar, nextStatus } from './MindMapNodeToolbar';
import type { MindMapNodeLayout } from '@/utils/mindMapLayout';
import type { TaskStatus } from '@/types';

interface MindMapNodeProps {
  node: MindMapNodeLayout;
  selected: boolean;
  onSelect: (taskId: string) => void;
  onToggleCollapse: (taskId: string) => void;
}

const statusStyles: Record<string, { bg: string; text: string; label: string }> = {
  todo: { bg: 'bg-slate-100', text: 'text-slate-500', label: '待办' },
  doing: { bg: 'bg-blue-100', text: 'text-blue-600', label: '进行中' },
  done: { bg: 'bg-green-100', text: 'text-green-600', label: '已完成' },
  paused: { bg: 'bg-amber-100', text: 'text-amber-600', label: '暂停' },
};

export function MindMapNode({ node, selected, onSelect, onToggleCollapse }: MindMapNodeProps) {
  const { addChildTask, addSiblingTask, deleteTask, updateTaskField, linkResource } = useTaskStore();
  const { addResource } = useResourceStore();
  const st = statusStyles[node.task.status] ?? statusStyles.todo;
  const overdue = isOverdue(node.task);
  const dueSoon = isDueSoon(node.task);
  const hasResources = node.task.linkedResourceIds.length > 0;
  const hasReminder = node.task.schedule?.reminderAt !== undefined;
  const isRoot = node.task.parentId === null;

  const [menuVisible, setMenuVisible] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const openMenu = useCallback(() => {
    if (closeTimer.current) { window.clearTimeout(closeTimer.current); closeTimer.current = null; }
    setMenuVisible(true);
  }, []);
  const scheduleCloseMenu = useCallback(() => {
    closeTimer.current = window.setTimeout(() => setMenuVisible(false), 200);
  }, []);
  useEffect(() => () => { if (closeTimer.current) window.clearTimeout(closeTimer.current); }, []);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(node.title);
  const [resDragOver, setResDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (editing && inputRef.current) { inputRef.current.focus(); inputRef.current.select(); } }, [editing]);

  const { attributes, listeners, setNodeRef: setDragRef } =
    useDraggable({ id: `mm-drag:${node.taskId}`, data: { taskId: node.taskId } });

  const { setNodeRef: setBodyDropRef, isOver: isBodyOver } =
    useDroppable({ id: `task:${node.taskId}:body` });

  const handleSave = () => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== node.title) updateTaskField(node.id, { title: trimmed });
    setEditing(false);
    setEditTitle(node.title);
  };

  const handleCycleStatus = () => {
    updateTaskField(node.id, { status: (nextStatus[node.task.status] ?? 'todo') as TaskStatus });
  };

  const handleDelete = () => { if (confirm('确定删除该任务及其所有子任务吗？')) deleteTask(node.id); };

  const handleAddNote = async () => {
    const res = await addResource({
      projectId: node.task.projectId,
      type: 'note',
      title: `${node.title} - 笔记`,
      tags: [],
      noteContent: '',
    });
    await linkResource(node.taskId, res.id);
  };

  const onResDragOver = (e: React.DragEvent) => {
    if (hasDraggedResource(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setResDragOver(true); }
  };
  const onResDragLeave = () => setResDragOver(false);
  const onResDrop = (e: React.DragEvent) => {
    setResDragOver(false);
    const rid = getDraggedResourceId(e);
    if (rid) { e.preventDefault(); linkResource(node.taskId, rid); }
  };

  return (
    <div
      ref={setBodyDropRef}
      data-mindmap-node
      data-task-id={node.taskId}
      className={cn(
        'absolute select-none rounded-lg border bg-white px-3 py-2 shadow-sm transition-shadow hover:shadow-md',
        selected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-slate-200',
        resDragOver && 'ring-2 ring-emerald-400 bg-emerald-50',
        isBodyOver && !resDragOver && 'ring-2 ring-blue-400 bg-blue-50',
      )}
      style={{ transform: `translate(${node.x}px, ${node.y}px)`, width: node.width, minHeight: node.height }}
      onClick={() => { if (!editing) onSelect(node.taskId); }}
      onMouseEnter={openMenu}
      onMouseLeave={scheduleCloseMenu}
      onDragOver={onResDragOver}
      onDragLeave={onResDragLeave}
      onDrop={onResDrop}
    >
      {/* 拖拽 handle */}
      <button
        ref={setDragRef}
        data-drag-handle
        {...attributes}
        {...listeners}
        className="absolute -left-0.5 top-1/2 flex h-6 w-4 -translate-y-1/2 cursor-grab items-center justify-center rounded text-slate-300 hover:text-slate-500 active:cursor-grabbing"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <GripVertical size={12} />
      </button>

      {menuVisible && !editing && (
        <MindMapNodeToolbar
          onEdit={() => { setEditTitle(node.title); setEditing(true); }}
          onAddChild={() => addChildTask(node.id)}
          onAddSibling={() => addSiblingTask(node.id)}
          onAddNote={handleAddNote}
          onDelete={handleDelete}
          onCycleStatus={handleCycleStatus}
          onToggleCollapse={node.hasChildren ? () => onToggleCollapse(node.taskId) : undefined}
          isCollapsed={node.collapsed}
          isRoot={isRoot}
          status={node.task.status}
          onMouseEnter={openMenu}
          onMouseLeave={scheduleCloseMenu}
        />
      )}

      {isBodyOver && !resDragOver && (
        <div className="absolute -bottom-6 left-0 rounded bg-blue-600 px-2 py-0.5 text-[10px] text-white shadow">
          作为子任务
        </div>
      )}

      {editing ? (
        <input
          ref={inputRef}
          className="w-full rounded border border-blue-400 bg-white px-1 py-0.5 text-sm outline-none"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') { setEditTitle(node.title); setEditing(false); } }}
          onBlur={handleSave}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        />
      ) : (
        <p
          className="line-clamp-2 cursor-pointer pl-3 text-sm font-medium text-slate-800"
          onDoubleClick={(e) => { e.stopPropagation(); setEditTitle(node.title); setEditing(true); }}
        >
          {node.title}
        </p>
      )}

      <div className="mt-1.5 flex items-center gap-1.5 pl-3">
        <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', st.bg, st.text)}>{st.label}</span>
        {overdue && <span className="text-[10px] font-medium text-red-500">逾期</span>}
        {!overdue && dueSoon && <span className="text-[10px] font-medium text-blue-500">今日</span>}
        {hasResources && (
          <span className="flex items-center text-[10px] text-slate-400">
            <Paperclip size={9} className="mr-0.5" />{node.task.linkedResourceIds.length}
          </span>
        )}
        {hasReminder && <Bell size={9} className="text-slate-400" />}
      </div>

      {resDragOver && (
        <div className="mt-1 rounded bg-emerald-100 px-1.5 py-0.5 text-center text-[10px] text-emerald-700">
          释放关联资源
        </div>
      )}

      {node.hasChildren && (
        <button
          className="absolute -right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border bg-white text-slate-400 shadow-sm hover:bg-slate-50 hover:text-slate-600"
          onClick={(e) => { e.stopPropagation(); onToggleCollapse(node.taskId); }}
        >
          {node.collapsed ? (
            <span className="text-[9px] font-bold">{node.childrenCount}</span>
          ) : (
            <ChevronRight size={12} className="rotate-90" />
          )}
        </button>
      )}
    </div>
  );
}
