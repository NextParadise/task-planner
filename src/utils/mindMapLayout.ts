import type { TaskNode, Resource } from '@/types';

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

export interface MindMapResourceLayout {
  id: string;
  resourceId: string;
  taskId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  resource: Resource;
}

export interface MindMapResourceEdgeLayout {
  id: string;
  taskId: string;
  resourceId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface MindMapLayoutResult {
  nodes: MindMapNodeLayout[];
  edges: MindMapEdgeLayout[];
  resourceNodes: MindMapResourceLayout[];
  resourceEdges: MindMapResourceEdgeLayout[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
}

interface LayoutOptions {
  collapsedIds: Set<string>;
  resources?: Resource[];
  nodeWidth?: number;
  nodeHeight?: number;
  horizontalGap?: number;
  verticalGap?: number;
}

interface TreeItem {
  task: TaskNode;
  children: TreeItem[];
  subtreeHeight: number;
  resourceCount: number;
}

const DEFAULTS = { nodeWidth: 220, nodeHeight: 76, horizontalGap: 120, verticalGap: 28 };
const RES_WIDTH = 180;
const RES_HEIGHT = 42;
const RES_GAP = 6;
const MAX_VISIBLE_RES = 3;

function buildTree(tasks: TaskNode[]): TreeItem[] {
  const map = new Map<string, TreeItem>();
  const roots: TreeItem[] = [];
  for (const t of tasks) {
    map.set(t.id, { task: t, children: [], subtreeHeight: 0, resourceCount: Math.min(t.linkedResourceIds.length, MAX_VISIBLE_RES + 1) });
  }
  for (const t of tasks) {
    const item = map.get(t.id)!;
    if (t.parentId === null) roots.push(item);
    else map.get(t.parentId)?.children.push(item);
  }
  const sortChildren = (items: TreeItem[]) => {
    items.sort((a, b) => a.task.order - b.task.order);
    items.forEach((i) => sortChildren(i.children));
  };
  sortChildren(roots);
  return roots;
}

/** 资源区域占用的额外高度 */
function resExtraHeight(count: number): number {
  if (count === 0) return 0;
  const visible = Math.min(count, MAX_VISIBLE_RES);
  const hasMore = count > MAX_VISIBLE_RES;
  const rows = visible + (hasMore ? 1 : 0);
  return rows * RES_HEIGHT + rows * RES_GAP;
}

function calcHeight(item: TreeItem, collapsed: Set<string>, nh: number, vg: number, hasResources: boolean): number {
  const resH = hasResources ? resExtraHeight(item.resourceCount) : 0;
  const nodeTotal = nh + resH;
  const visibleChildren = collapsed.has(item.task.id) ? [] : item.children;
  if (visibleChildren.length === 0) {
    item.subtreeHeight = nodeTotal;
    return nodeTotal;
  }
  let total = 0;
  for (let i = 0; i < visibleChildren.length; i++) {
    if (i > 0) total += vg;
    total += calcHeight(visibleChildren[i], collapsed, nh, vg, hasResources);
  }
  item.subtreeHeight = Math.max(nodeTotal, total);
  return item.subtreeHeight;
}

function assignPositions(
  item: TreeItem,
  depth: number,
  yStart: number,
  collapsed: Set<string>,
  opts: Required<typeof DEFAULTS>,
  nodes: MindMapNodeLayout[],
  edges: MindMapEdgeLayout[],
  hasResources: boolean
) {
  const { nodeWidth, nodeHeight, horizontalGap, verticalGap } = opts;
  const x = depth * (nodeWidth + horizontalGap);
  const isCollapsed = collapsed.has(item.task.id);
  const visibleChildren = isCollapsed ? [] : item.children;
  const resH = hasResources ? resExtraHeight(item.resourceCount) : 0;
  const nodeTotal = nodeHeight + resH;

  const y = yStart + (item.subtreeHeight - nodeTotal) / 2;

  nodes.push({
    id: item.task.id,
    taskId: item.task.id,
    title: item.task.title,
    x, y,
    width: nodeWidth,
    height: nodeHeight,
    depth,
    parentId: item.task.parentId ?? undefined,
    hasChildren: item.children.length > 0,
    childrenCount: item.children.length,
    collapsed: isCollapsed,
    task: item.task,
  });

  let cursor = yStart;
  for (const child of visibleChildren) {
    assignPositions(child, depth + 1, cursor, collapsed, opts, nodes, edges, hasResources);
    const childResH = hasResources ? resExtraHeight(child.resourceCount) : 0;
    const childNodeTotal = nodeHeight + childResH;
    const childY = cursor + (child.subtreeHeight - childNodeTotal) / 2;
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

export function buildMindMapLayout(
  tasks: TaskNode[],
  options: LayoutOptions
): MindMapLayoutResult {
  const opts = { ...DEFAULTS, ...options };
  const roots = buildTree(tasks);
  const hasResources = !!options.resources && options.resources.length > 0;
  const resourceMap = new Map<string, Resource>();
  if (options.resources) {
    for (const r of options.resources) resourceMap.set(r.id, r);
  }

  const empty: MindMapLayoutResult = {
    nodes: [], edges: [], resourceNodes: [], resourceEdges: [],
    bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 },
  };
  if (roots.length === 0) return empty;

  for (const root of roots) calcHeight(root, options.collapsedIds, opts.nodeHeight, opts.verticalGap, hasResources);

  const nodes: MindMapNodeLayout[] = [];
  const edges: MindMapEdgeLayout[] = [];
  let cursor = 0;
  for (const root of roots) {
    assignPositions(root, 0, cursor, options.collapsedIds, opts, nodes, edges, hasResources);
    cursor += root.subtreeHeight + opts.verticalGap;
  }

  // 生成资源布局
  const resourceNodes: MindMapResourceLayout[] = [];
  const resourceEdges: MindMapResourceEdgeLayout[] = [];

  if (hasResources) {
    for (const node of nodes) {
      const task = node.task;
      if (task.linkedResourceIds.length === 0) continue;
      const visibleIds = task.linkedResourceIds.slice(0, MAX_VISIBLE_RES);
      const resX = node.x + (node.width - RES_WIDTH) / 2;
      let resY = node.y + node.height + RES_GAP;

      for (const rid of visibleIds) {
        const res = resourceMap.get(rid);
        if (!res) continue;
        resourceNodes.push({
          id: `res:${rid}:${task.id}`,
          resourceId: rid,
          taskId: task.id,
          x: resX, y: resY,
          width: RES_WIDTH, height: RES_HEIGHT,
          resource: res,
        });
        resourceEdges.push({
          id: `resedge:${task.id}->${rid}`,
          taskId: task.id, resourceId: rid,
          fromX: node.x + node.width / 2,
          fromY: node.y + node.height,
          toX: resX + RES_WIDTH / 2,
          toY: resY,
        });
        resY += RES_HEIGHT + RES_GAP;
      }
    }
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  }
  for (const r of resourceNodes) {
    minY = Math.min(minY, r.y);
    maxY = Math.max(maxY, r.y + r.height);
  }

  return {
    nodes, edges, resourceNodes, resourceEdges,
    bounds: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY },
  };
}
