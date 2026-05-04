import { useState, useCallback, useMemo } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  rectIntersection,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { GripVertical, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useTaskStore } from '@/store/taskStore';
import { DraggableTaskNodeItem } from './DraggableTaskNodeItem';
import type { TaskTreeNode } from '@/utils/treeHelper';
import { parseDropId, isInvalidDrop } from '@/utils/dragHelper';

function NodeList({ nodes, depth, activeId, overId, invalidTarget }: {
  nodes: TaskTreeNode[];
  depth: number;
  activeId: string | null;
  overId: string | null;
  invalidTarget: boolean;
}) {
  const { expandedIds } = useTaskStore();
  return (
    <>
      {nodes.map((node) => (
        <div key={node.id}>
          <DraggableTaskNodeItem
            node={node}
            depth={depth}
            isRoot={node.parentId === null}
            activeId={activeId}
            overId={overId}
            isInvalid={invalidTarget}
          />
          {node.children.length > 0 && expandedIds.has(node.id) && (
            <NodeList
              nodes={node.children}
              depth={depth + 1}
              activeId={activeId}
              overId={overId}
              invalidTarget={invalidTarget}
            />
          )}
        </div>
      ))}
    </>
  );
}

function RootDropZone({ active, isOver }: { active: boolean; isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: 'root:bottom' });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'mx-2 mt-2 flex items-center justify-center rounded-md border-2 border-dashed transition-colors',
        !active && 'h-6 border-transparent',
        active && !isOver && 'h-10 border-slate-300 text-slate-400',
        active && isOver && 'h-10 border-blue-400 bg-blue-50 text-blue-600',
      )}
    >
      {active && (
        <span className="text-xs">
          {isOver ? '释放到根级' : '拖到这里移动到根级'}
        </span>
      )}
    </div>
  );
}

export function DraggableTaskTree() {
  const { tree, flat, loading, expandAll, collapseAll, moveTask } = useTaskStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // 从 drag id 提取 taskId
  const activeTaskId = activeId?.startsWith('drag:') ? activeId.slice(5) : null;

  // 判断当前 over 是否为非法目标
  const invalidTarget = useMemo(() => {
    if (!activeTaskId || !overId) return false;
    const parsed = parseDropId(overId);
    if (!parsed || parsed.type === 'root') return false;
    return isInvalidDrop(activeTaskId, parsed.taskId, flat);
  }, [activeTaskId, overId, flat]);

  const handleDragStart = useCallback((e: DragStartEvent) => {
    setActiveId(String(e.active.id));
  }, []);

  const handleDragOver = useCallback((e: DragOverEvent) => {
    setOverId(e.over ? String(e.over.id) : null);
  }, []);

  const handleDragEnd = useCallback((e: DragEndEvent) => {
    const dragTaskId = activeTaskId;
    const dropId = e.over ? String(e.over.id) : null;

    setActiveId(null);
    setOverId(null);

    if (!dragTaskId || !dropId) return;
    const parsed = parseDropId(dropId);
    if (!parsed) return;

    // 非法 drop 防御
    if (parsed.type === 'task' && isInvalidDrop(dragTaskId, parsed.taskId, flat)) {
      console.warn('非法拖拽目标：不能移到自身或子孙节点');
      return;
    }

    if (parsed.type === 'root') {
      const rootTasks = flat.filter((t) => t.parentId === null).sort((a, b) => a.order - b.order);
      moveTask(dragTaskId, null, rootTasks.length);
      return;
    }

    const targetTask = flat.find((t) => t.id === parsed.taskId);
    if (!targetTask) return;

    if (parsed.position === 'body') {
      const children = flat.filter((t) => t.parentId === parsed.taskId).sort((a, b) => a.order - b.order);
      moveTask(dragTaskId, parsed.taskId!, children.length);
    } else {
      const siblings = flat
        .filter((t) => t.parentId === targetTask.parentId)
        .sort((a, b) => a.order - b.order);
      const targetIndex = siblings.findIndex((t) => t.id === parsed.taskId);
      const newIndex = parsed.position === 'top' ? targetIndex : targetIndex + 1;
      moveTask(dragTaskId, targetTask.parentId, newIndex);
    }
  }, [activeTaskId, flat, moveTask]);

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
    setOverId(null);
  }, []);

  if (loading) {
    return <p className="p-4 text-center text-sm text-slate-400">加载中…</p>;
  }

  const activeTitle = activeTaskId ? flat.find((t) => t.id === activeTaskId)?.title : '';

  return (
    <div className={cn('flex h-full flex-col', activeId && 'cursor-grabbing select-none')}>
      <div className="flex items-center gap-1 border-b border-slate-200 px-3 py-2">
        <span className="flex-1 text-xs font-medium text-slate-500">任务树</span>
        <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" title="全部展开" onClick={expandAll}>
          <ChevronsUpDown size={14} />
        </button>
        <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" title="全部折叠" onClick={collapseAll}>
          <ChevronsDownUp size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-auto px-1 py-2">
        <DndContext
          sensors={sensors}
          collisionDetection={rectIntersection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <NodeList
            nodes={tree}
            depth={0}
            activeId={activeId}
            overId={overId}
            invalidTarget={invalidTarget}
          />
          <RootDropZone active={!!activeId} isOver={overId === 'root:bottom'} />
          <DragOverlay dropAnimation={null}>
            {activeId ? (
              <div className="flex items-center gap-1.5 rounded-md border border-blue-300 bg-white/95 px-3 py-1.5 text-sm text-slate-700 shadow-lg">
                <GripVertical size={12} className="text-slate-400" />
                {activeTitle}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
