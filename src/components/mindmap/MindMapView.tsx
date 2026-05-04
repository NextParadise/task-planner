import { useMemo, useRef, useCallback, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  pointerWithin,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { GripVertical, Network } from 'lucide-react';
import type { TaskNode, Resource } from '@/types';
import { buildMindMapLayout } from '@/utils/mindMapLayout';
import { useMindMapStore } from '@/store/mindMapStore';
import { useResourcePreviewStore } from '@/store/resourcePreviewStore';
import { useTaskStore } from '@/store/taskStore';
import { parseDropId, isInvalidDrop } from '@/utils/dragHelper';
import { MindMapNode } from './MindMapNode';
import { MindMapEdges } from './MindMapEdges';
import { MindMapToolbar } from './MindMapToolbar';
import { MindMapResourceCard } from './MindMapResourceCard';

interface MindMapViewProps {
  tasks: TaskNode[];
  resources: Resource[];
  selectedTaskId?: string | null;
  onSelectTask: (taskId: string) => void;
}

function clampZoom(z: number) { return Math.min(2, Math.max(0.3, z)); }

function RootDropZone({ active, isOver }: { active: boolean; isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: 'root:bottom' });
  if (!active) return null;
  return (
    <div
      ref={setNodeRef}
      className={`absolute bottom-4 left-4 z-10 rounded-md border-2 border-dashed px-4 py-2 text-xs transition-colors ${
        isOver ? 'border-blue-400 bg-blue-50 text-blue-600' : 'border-slate-300 text-slate-400'
      }`}
    >
      {isOver ? '释放到根级' : '拖到这里移动到根级'}
    </div>
  );
}

export function MindMapView({ tasks, resources, selectedTaskId, onSelectTask }: MindMapViewProps) {
  const store = useMindMapStore();
  const { openPreview } = useResourcePreviewStore();
  const { flat, unlinkResource, moveTask } = useTaskStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const panning = useRef<{ startX: number; startY: number; startPan: { x: number; y: number } } | null>(null);

  // 任务拖拽状态
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const activeTaskId = activeDragId?.startsWith('mm-drag:') ? activeDragId.slice(8) : null;

  const layout = useMemo(
    () => buildMindMapLayout(tasks, { collapsedIds: store.collapsedIds, resources }),
    [tasks, store.collapsedIds, resources]
  );

  const canvasW = layout.bounds.width + 400;
  const canvasH = layout.bounds.height + 200;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  // 以鼠标为中心缩放
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const oldZoom = store.zoom;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = clampZoom(oldZoom * factor);

      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const worldX = (mouseX - store.pan.x) / oldZoom;
      const worldY = (mouseY - store.pan.y) / oldZoom;

      store.setZoom(newZoom);
      store.setPan({ x: mouseX - worldX * newZoom, y: mouseY - worldY * newZoom });
    },
    [store.zoom, store.pan, store.setZoom, store.setPan]
  );

  // 画布平移：拖拽中/编辑中不允许
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if (activeDragId) return;
      const target = e.target as HTMLElement;
      if (target.closest('[data-mindmap-node]') ||
          target.closest('[data-drag-handle]') ||
          target.closest('[data-node-menu]') ||
          target.closest('input, textarea, button, select')) return;
      panning.current = { startX: e.clientX, startY: e.clientY, startPan: { ...store.pan } };
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
    },
    [store.pan, activeDragId]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!panning.current) return;
      const dx = e.clientX - panning.current.startX;
      const dy = e.clientY - panning.current.startY;
      store.setPan({ x: panning.current.startPan.x + dx, y: panning.current.startPan.y + dy });
    },
    [store.setPan]
  );

  const handleMouseUp = useCallback(() => {
    if (!panning.current) return;
    panning.current = null;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  // dnd-kit 任务拖拽
  const handleDragStart = useCallback((e: DragStartEvent) => setActiveDragId(String(e.active.id)), []);
  const handleDragOver = useCallback((e: DragOverEvent) => setOverId(e.over ? String(e.over.id) : null), []);
  const handleDragCancel = useCallback(() => { setActiveDragId(null); setOverId(null); }, []);

  const handleDragEnd = useCallback((e: DragEndEvent) => {
    const taskId = activeTaskId;
    const dropStr = e.over ? String(e.over.id) : null;
    setActiveDragId(null);
    setOverId(null);
    if (!taskId || !dropStr) return;

    const parsed = parseDropId(dropStr);
    if (!parsed) return;
    if (parsed.type === 'task' && isInvalidDrop(taskId, parsed.taskId, flat)) return;

    if (parsed.type === 'root') {
      const rootTasks = flat.filter((t) => t.parentId === null).sort((a, b) => a.order - b.order);
      moveTask(taskId, null, rootTasks.length);
      return;
    }

    const target = flat.find((t) => t.id === parsed.taskId);
    if (!target) return;

    if (parsed.position === 'body') {
      const children = flat.filter((t) => t.parentId === parsed.taskId).sort((a, b) => a.order - b.order);
      moveTask(taskId, parsed.taskId!, children.length);
    } else {
      const siblings = flat.filter((t) => t.parentId === target.parentId).sort((a, b) => a.order - b.order);
      const idx = siblings.findIndex((t) => t.id === parsed.taskId);
      moveTask(taskId, target.parentId, parsed.position === 'top' ? idx : idx + 1);
    }
  }, [activeTaskId, flat, moveTask]);

  const fitView = useCallback(() => {
    const c = containerRef.current;
    if (!c || layout.nodes.length === 0) { store.resetPan(); store.resetZoom(); return; }
    const bw = layout.bounds.width + 80;
    const bh = layout.bounds.height + 80;
    const zoom = clampZoom(Math.min(c.clientWidth / bw, c.clientHeight / bh));
    store.setZoom(zoom);
    store.setPan({
      x: (c.clientWidth / zoom - layout.bounds.width) / 2 - layout.bounds.minX,
      y: (c.clientHeight / zoom - layout.bounds.height) / 2 - layout.bounds.minY,
    });
  }, [layout, store]);

  const locateSelected = useCallback(() => {
    if (!selectedTaskId) return;
    const c = containerRef.current;
    if (!c) return;
    const n = layout.nodes.find((nd) => nd.taskId === selectedTaskId);
    if (!n) return;
    store.setPan({
      x: c.clientWidth / (2 * store.zoom) - n.x - n.width / 2,
      y: c.clientHeight / (2 * store.zoom) - n.y - n.height / 2,
    });
  }, [selectedTaskId, layout.nodes, store.zoom, store.setPan]);

  const collapseAllHandler = useCallback(() => {
    store.collapseAll(tasks.filter((t) => tasks.some((c) => c.parentId === t.id)).map((t) => t.id));
  }, [tasks, store.collapseAll]);

  if (tasks.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-slate-400">
        <div className="text-center">
          <Network size={40} className="mx-auto mb-2" />
          <p className="text-sm">暂无任务，创建任务后将在这里生成思维导图</p>
        </div>
      </div>
    );
  }

  const activeTitle = activeTaskId ? flat.find((t) => t.id === activeTaskId)?.title : '';

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div
        ref={containerRef}
        className="relative h-full overflow-hidden overscroll-none bg-slate-50"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: panning.current ? 'grabbing' : activeDragId ? 'default' : 'grab' }}
      >
        <MindMapToolbar
          zoom={store.zoom}
          onZoomIn={store.zoomIn}
          onZoomOut={store.zoomOut}
          onResetZoom={store.resetZoom}
          onFitView={fitView}
          onExpandAll={store.expandAll}
          onCollapseAll={collapseAllHandler}
          onResetPan={store.resetPan}
          onLocateSelected={locateSelected}
          hasSelection={!!selectedTaskId}
        />

        <div
          style={{
            transform: `scale(${store.zoom}) translate(${store.pan.x}px, ${store.pan.y}px)`,
            transformOrigin: '0 0',
            position: 'relative',
            width: canvasW,
            height: canvasH,
          }}
        >
          <MindMapEdges edges={layout.edges} resourceEdges={layout.resourceEdges} width={canvasW} height={canvasH} />
          {layout.nodes.map((node) => (
            <div key={node.id} data-mindmap-node>
              <MindMapNode
                node={node}
                selected={selectedTaskId === node.taskId}
                onSelect={onSelectTask}
                onToggleCollapse={store.toggleCollapsed}
              />
            </div>
          ))}
          {layout.resourceNodes.map((rn) => (
            <MindMapResourceCard key={rn.id} layout={rn} onPreview={openPreview} onUnlink={unlinkResource} />
          ))}
          <RootDropZone active={!!activeDragId} isOver={overId === 'root:bottom'} />
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDragId ? (
            <div className="flex items-center gap-1.5 rounded-md border border-blue-300 bg-white/95 px-3 py-1.5 text-sm text-slate-700 shadow-lg">
              <GripVertical size={12} className="text-slate-400" />
              {activeTitle}
            </div>
          ) : null}
        </DragOverlay>
      </div>
    </DndContext>
  );
}
