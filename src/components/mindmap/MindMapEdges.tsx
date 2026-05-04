import type { MindMapEdgeLayout, MindMapResourceEdgeLayout } from '@/utils/mindMapLayout';

interface MindMapEdgesProps {
  edges: MindMapEdgeLayout[];
  resourceEdges?: MindMapResourceEdgeLayout[];
  width: number;
  height: number;
}

export function MindMapEdges({ edges, resourceEdges = [], width, height }: MindMapEdgesProps) {
  return (
    <svg
      className="pointer-events-none absolute left-0 top-0"
      width={width}
      height={height}
      style={{ overflow: 'visible' }}
    >
      {/* 任务连线：实线 */}
      {edges.map((edge) => {
        const midX = (edge.fromX + edge.toX) / 2;
        const d = `M ${edge.fromX} ${edge.fromY} C ${midX} ${edge.fromY}, ${midX} ${edge.toY}, ${edge.toX} ${edge.toY}`;
        return (
          <path key={edge.id} d={d} fill="none" stroke="#cbd5e1" strokeWidth={2} />
        );
      })}
      {/* 资源连线：虚线 */}
      {resourceEdges.map((edge) => {
        const d = `M ${edge.fromX} ${edge.fromY} L ${edge.toX} ${edge.toY}`;
        return (
          <path
            key={edge.id}
            d={d}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
        );
      })}
    </svg>
  );
}
