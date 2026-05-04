import type { TaskNode } from '@/types';

export interface MindMapNodeLayout {
  id: string;
  taskId: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
  parentId?: string;
  hasChildren: boolean;
  childrenCount: number;
  collapsed: boolean;
  task: TaskNode;
}

export interface MindMapEdgeLayout {
  id: string;
  fromId: string;
  toId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface MindMapLayoutResult {
  nodes: MindMapNodeLayout[];
  edges: MindMapEdgeLayout[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
}

interface LayoutOptions {
  collapsedIds: Set<string>;
  nodeWidth?: number;
  nodeHeight?: number;
  horizontalGap?: number;
  verticalGap?: number;
}

interface TreeItem {
  task: TaskNode;
  children: TreeItem[];
  subtreeHeight: number;
}

const DEFAULTS = { nodeWidth: 220, nodeHeight: 76, horizontalGap: 120, verticalGap: 28 };

/** 从扁平任务列表构建内部树 */
function buildTree(tasks: TaskNode[]): TreeItem[] {
  const map = new Map<string, TreeItem>();
  const roots: TreeItem[] = [];
  for (const t of tasks) map.set(t.id, { task: t, children: [], subtreeHeight: 0 });
  for (const t of tasks) {
    const item = map.get(t.id)!;
    if (t.parentId === null) {
      roots.push(item);
    } else {
      map.get(t.parentId)?.children.push(item);
    }
  }
  const sortChildren = (items: TreeItem[]) => {
    items.sort((a, b) => a.task.order - b.task.order);
    items.forEach((i) => sortChildren(i.children));
  };
  sortChildren(roots);
  return roots;
}

/** 第一趟：自底向上计算子树高度 */
function calcHeight(item: TreeItem, collapsed: Set<string>, nh: number, vg: number): number {
  const visibleChildren = collapsed.has(item.task.id) ? [] : item.children;
  if (visibleChildren.length === 0) {
    item.subtreeHeight = nh;
    return nh;
  }
  let total = 0;
  for (let i = 0; i < visibleChildren.length; i++) {
    if (i > 0) total += vg;
    total += calcHeight(visibleChildren[i], collapsed, nh, vg);
  }
  item.subtreeHeight = Math.max(nh, total);
  return item.subtreeHeight;
}

/** 第二趟：自顶向下分配坐标 */
function assignPositions(
  item: TreeItem,
  depth: number,
  yStart: number,
  collapsed: Set<string>,
  opts: Required<typeof DEFAULTS>,
  nodes: MindMapNodeLayout[],
  edges: MindMapEdgeLayout[]
) {
  const { nodeWidth, nodeHeight, horizontalGap, verticalGap } = opts;
  const x = depth * (nodeWidth + horizontalGap);
  const isCollapsed = collapsed.has(item.task.id);
  const visibleChildren = isCollapsed ? [] : item.children;

  // 父节点 y 居中于子树高度
  const y = yStart + (item.subtreeHeight - nodeHeight) / 2;

  nodes.push({
    id: item.task.id,
    taskId: item.task.id,
    title: item.task.title,
    x,
    y,
    width: nodeWidth,
    height: nodeHeight,
    depth,
    parentId: item.task.parentId ?? undefined,
    hasChildren: item.children.length > 0,
    childrenCount: item.children.length,
    collapsed: isCollapsed,
    task: item.task,
  });

  // 递归子节点
  let cursor = yStart;
  for (const child of visibleChildren) {
    assignPositions(child, depth + 1, cursor, collapsed, opts, nodes, edges);
    // 添加边：父节点右侧中点 → 子节点左侧中点
    const childY = cursor + (child.subtreeHeight - nodeHeight) / 2;
    edges.push({
      id: `${item.task.id}->${child.task.id}`,
      fromId: item.task.id,
      toId: child.task.id,
      fromX: x + nodeWidth,
      fromY: y + nodeHeight / 2,
      toX: (depth + 1) * (nodeWidth + horizontalGap),
      toY: childY + nodeHeight / 2,
    });
    cursor += child.subtreeHeight + verticalGap;
  }
}

/** 主入口：任务列表 → 思维导图布局 */
export function buildMindMapLayout(
  tasks: TaskNode[],
  options: LayoutOptions
): MindMapLayoutResult {
  const opts = { ...DEFAULTS, ...options };
  const roots = buildTree(tasks);

  if (roots.length === 0) {
    return {
      nodes: [],
      edges: [],
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 },
    };
  }

  // 第一趟：计算高度
  for (const root of roots) {
    calcHeight(root, options.collapsedIds, opts.nodeHeight, opts.verticalGap);
  }

  // 第二趟：分配位置
  const nodes: MindMapNodeLayout[] = [];
  const edges: MindMapEdgeLayout[] = [];
  let cursor = 0;

  // 根节点的 parentId 为 null，跳过虚拟根直接布局
  for (const root of roots) {
    assignPositions(root, 0, cursor, options.collapsedIds, opts, nodes, edges);
    cursor += root.subtreeHeight + opts.verticalGap;
  }

  // 计算边界
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  }

  return {
    nodes,
    edges,
    bounds: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY },
  };
}
