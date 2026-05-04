import { useMemo, useRef, useCallback } from 'react';
import { Network } from 'lucide-react';
import type { TaskNode, Resource } from '@/types';
import { buildMindMapLayout } from '@/utils/mindMapLayout';
import { useMindMapStore } from '@/store/mindMapStore';
import { useResourcePreviewStore } from '@/store/resourcePreviewStore';
import { useTaskStore } from '@/store/taskStore';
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

export function MindMapView({ tasks, resources, selectedTaskId, onSelectTask }: MindMapViewProps) {
  const store = useMindMapStore();
  const { openPreview } = useResourcePreviewStore();
  const { unlinkResource } = useTaskStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ startX: number; startY: number; startPan: { x: number; y: number } } | null>(null);

  const layout = useMemo(
    () => buildMindMapLayout(tasks, { collapsedIds: store.collapsedIds, resources }),
    [tasks, store.collapsedIds, resources]
  );

  const canvasW = layout.bounds.width + 400;
  const canvasH = layout.bounds.height + 200;

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        store.setZoom(store.zoom + (e.deltaY > 0 ? -0.08 : 0.08));
      }
    },
    [store.zoom, store.setZoom]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if ((e.target as HTMLElement).closest('[data-mindmap-node]')) return;
      dragging.current = { startX: e.clientX, startY: e.clientY, startPan: { ...store.pan } };
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
    },
    [store.pan]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging.current) return;
      const dx = (e.clientX - dragging.current.startX) / store.zoom;
      const dy = (e.clientY - dragging.current.startY) / store.zoom;
      store.setPan({ x: dragging.current.startPan.x + dx, y: dragging.current.startPan.y + dy });
    },
    [store.zoom, store.setPan]
  );

  const handleMouseUp = useCallback(() => {
    if (!dragging.current) return;
    dragging.current = null;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const fitView = useCallback(() => {
    const container = containerRef.current;
    if (!container || layout.nodes.length === 0) { store.resetPan(); store.resetZoom(); return; }
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const bw = layout.bounds.width + 80;
    const bh = layout.bounds.height + 80;
    const zoom = Math.max(0.3, Math.min(2, Math.min(cw / bw, ch / bh)));
    store.setZoom(zoom);
    store.setPan({
      x: (cw / zoom - layout.bounds.width) / 2 - layout.bounds.minX,
      y: (ch / zoom - layout.bounds.height) / 2 - layout.bounds.minY,
    });
  }, [layout, store]);

  const locateSelected = useCallback(() => {
    if (!selectedTaskId) return;
    const container = containerRef.current;
    if (!container) return;
    const node = layout.nodes.find((n) => n.taskId === selectedTaskId);
    if (!node) return;
    store.setPan({
      x: container.clientWidth / (2 * store.zoom) - node.x - node.width / 2,
      y: container.clientHeight / (2 * store.zoom) - node.y - node.height / 2,
    });
  }, [selectedTaskId, layout.nodes, store.zoom, store.setPan]);

  const collapseAllHandler = useCallback(() => {
    const parentIds = tasks.filter((t) => tasks.some((c) => c.parentId === t.id)).map((t) => t.id);
    store.collapseAll(parentIds);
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

  return (
    <div
      ref={containerRef}
      className="relative h-full overflow-hidden bg-slate-50"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ cursor: dragging.current ? 'grabbing' : 'grab' }}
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
        <MindMapEdges
          edges={layout.edges}
          resourceEdges={layout.resourceEdges}
          width={canvasW}
          height={canvasH}
        />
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
          <MindMapResourceCard
            key={rn.id}
            layout={rn}
            onPreview={openPreview}
            onUnlink={unlinkResource}
          />
        ))}
      </div>
    </div>
  );
}
