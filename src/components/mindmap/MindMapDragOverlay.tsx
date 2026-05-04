import type { MindMapNodeLayout, MindMapEdgeLayout } from '@/utils/mindMapLayout';
import { cn } from '@/utils/cn';

interface MindMapDragOverlayProps {
  nodes: MindMapNodeLayout[];
  edges: MindMapEdgeLayout[];
}

const statusStyles: Record<string, { bg: string; text: string; label: string }> = {
  todo: { bg: 'bg-slate-100', text: 'text-slate-500', label: '待办' },
  doing: { bg: 'bg-blue-100', text: 'text-blue-600', label: '进行中' },
  done: { bg: 'bg-green-100', text: 'text-green-600', label: '已完成' },
  paused: { bg: 'bg-amber-100', text: 'text-amber-600', label: '暂停' },
};

export function MindMapDragOverlay({ nodes, edges }: MindMapDragOverlayProps) {
  if (nodes.length === 0) return null;

  // 计算边界，把所有坐标偏移到 (0,0) 起始
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  }
  const w = maxX - minX;
  const h = maxY - minY;

  return (
    <div
      className="pointer-events-none relative opacity-80"
      style={{ width: w, height: h }}
    >
      {/* 连线 */}
      <svg
        className="pointer-events-none absolute left-0 top-0"
        width={w}
        height={h}
        style={{ overflow: 'visible' }}
      >
        {edges.map((edge) => {
          const fx = edge.fromX - minX;
          const fy = edge.fromY - minY;
          const tx = edge.toX - minX;
          const ty = edge.toY - minY;
          const midX = (fx + tx) / 2;
          return (
            <path
              key={edge.id}
              d={`M ${fx} ${fy} C ${midX} ${fy}, ${midX} ${ty}, ${tx} ${ty}`}
              fill="none"
              stroke="#93c5fd"
              strokeWidth={2}
            />
          );
        })}
      </svg>

      {/* 节点 */}
      {nodes.map((node) => {
        const st = statusStyles[node.task.status] ?? statusStyles.todo;
        return (
          <div
            key={node.id}
            className="absolute rounded-lg border border-blue-300 bg-white px-3 py-2 shadow-md"
            style={{
              transform: `translate(${node.x - minX}px, ${node.y - minY}px)`,
              width: node.width,
              minHeight: node.height,
            }}
          >
            <p className="line-clamp-2 text-sm font-medium text-slate-800">
              {node.title}
            </p>
            <div className="mt-1 flex items-center gap-1">
              <span className={cn('rounded px-1 py-0.5 text-[10px] font-medium', st.bg, st.text)}>
                {st.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
