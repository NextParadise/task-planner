import { useState, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { useTaskStore } from '@/store/taskStore';
import { DraggableTaskNodeItem } from './DraggableTaskNodeItem';
import type { TaskTreeNode } from '@/utils/treeHelper';
import { getVisibleNodeIds } from '@/utils/treeHelper';

function FlatList({
  nodes,
  depth,
  activeId,
}: {
  nodes: TaskTreeNode[];
  depth: number;
  activeId: string | null;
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
          />
          {node.children.length > 0 && expandedIds.has(node.id) && (
            <FlatList nodes={node.children} depth={depth + 1} activeId={activeId} />
          )}
        </div>
      ))}
    </>
  );
}

export function DraggableTaskTree() {
  const { tree, flat, expandedIds, loading, expandAll, collapseAll, moveTask } =
    useTaskStore();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const visibleIds = getVisibleNodeIds(tree, expandedIds);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveId(null);
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const activeTask = flat.find((t) => t.id === active.id);
      const overTask = flat.find((t) => t.id === over.id);
      if (!activeTask || !overTask) return;

      // 判断放置位置：如果放在同 parent 下则排序，否则成为子任务
      if (activeTask.parentId === overTask.parentId) {
        // 同级排序
        const siblings = flat
          .filter((t) => t.parentId === overTask.parentId)
          .sort((a, b) => a.order - b.order);
        const overIndex = siblings.findIndex((t) => t.id === over.id);
        moveTask(String(active.id), overTask.parentId, overIndex);
      } else {
        // 跨层级：移动为 over 的子任务
        const overChildren = flat
          .filter((t) => t.parentId === over.id)
          .sort((a, b) => a.order - b.order);
        moveTask(String(active.id), String(over.id), overChildren.length);
      }
    },
    [flat, moveTask]
  );

  if (loading) {
    return <p className="p-4 text-center text-sm text-slate-400">加载中…</p>;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-slate-200 px-3 py-2">
        <span className="flex-1 text-xs font-medium text-slate-500">任务树</span>
        <button
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          title="全部展开"
          onClick={expandAll}
        >
          <ChevronsUpDown size={14} />
        </button>
        <button
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          title="全部折叠"
          onClick={collapseAll}
        >
          <ChevronsDownUp size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-auto px-1 py-2">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={visibleIds} strategy={verticalListSortingStrategy}>
            <FlatList nodes={tree} depth={0} activeId={activeId} />
          </SortableContext>
          <DragOverlay>
            {activeId ? (
              <div className="rounded-md border border-blue-300 bg-blue-50 px-3 py-1.5 text-sm text-slate-700 shadow-lg">
                {flat.find((t) => t.id === activeId)?.title ?? ''}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
