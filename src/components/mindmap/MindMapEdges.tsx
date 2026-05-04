import type { MindMapEdgeLayout } from '@/utils/mindMapLayout';

interface MindMapEdgesProps {
  edges: MindMapEdgeLayout[];
  width: number;
  height: number;
}

export function MindMapEdges({ edges, width, height }: MindMapEdgesProps) {
  return (
    <svg
      className="pointer-events-none absolute left-0 top-0"
      width={width}
      height={height}
      style={{ overflow: 'visible' }}
    >
      {edges.map((edge) => {
        const midX = (edge.fromX + edge.toX) / 2;
        const d = `M ${edge.fromX} ${edge.fromY} C ${midX} ${edge.fromY}, ${midX} ${edge.toY}, ${edge.toX} ${edge.toY}`;
        return (
          <path
            key={edge.id}
            d={d}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={2}
          />
        );
      })}
    </svg>
  );
}
