import type { TaskNode } from '@/types';

/** 树节点类型：TaskNode + 递归 children */
export type TaskTreeNode = TaskNode & { children: TaskTreeNode[] };

/** 扁平数组转嵌套树，根节点 parentId === null */
export function flatToTree(nodes: TaskNode[]): TaskTreeNode[] {
  const map = new Map<string, TaskTreeNode>();
  const roots: TaskTreeNode[] = [];

  // 先为每个节点创建带 children 的副本
  for (const node of nodes) {
    map.set(node.id, { ...node, children: [] });
  }

  // 建立父子关系
  for (const node of nodes) {
    const treeNode = map.get(node.id)!;
    if (node.parentId === null) {
      roots.push(treeNode);
    } else {
      const parent = map.get(node.parentId);
      if (parent) {
        parent.children.push(treeNode);
      }
    }
  }

  // 每层按 order 排序
  const sortChildren = (list: TaskTreeNode[]) => {
    list.sort((a, b) => a.order - b.order);
    for (const item of list) {
      sortChildren(item.children);
    }
  };
  sortChildren(roots);

  return roots;
}

/** 在树中查找指定 id 的节点 */
export function findNodeInTree(
  tree: TaskTreeNode[],
  id: string
): TaskTreeNode | null {
  for (const node of tree) {
    if (node.id === id) return node;
    const found = findNodeInTree(node.children, id);
    if (found) return found;
  }
  return null;
}

/** 从扁平数组中收集 rootId 的所有后代 id（BFS，不含 rootId 自身） */
export function collectDescendantIds(
  flat: TaskNode[],
  rootId: string
): string[] {
  const childrenMap = new Map<string, string[]>();
  for (const node of flat) {
    if (node.parentId !== null) {
      const siblings = childrenMap.get(node.parentId) ?? [];
      siblings.push(node.id);
      childrenMap.set(node.parentId, siblings);
    }
  }

  const result: string[] = [];
  const queue = childrenMap.get(rootId) ?? [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    result.push(current);
    const kids = childrenMap.get(current);
    if (kids) queue.push(...kids);
  }
  return result;
}

/** 统计叶子节点的完成情况（叶子 = 没有 children 的节点） */
export function countTaskStats(tree: TaskTreeNode[]): {
  total: number;
  done: number;
} {
  let total = 0;
  let done = 0;

  const walk = (nodes: TaskTreeNode[]) => {
    for (const node of nodes) {
      if (node.children.length === 0) {
        total++;
        if (node.status === 'done') done++;
      } else {
        walk(node.children);
      }
    }
  };
  walk(tree);

  return { total, done };
}

/** 按显示顺序收集可见节点 id（折叠的子节点不包含） */
export function getVisibleNodeIds(
  tree: TaskTreeNode[],
  expandedIds: Set<string>
): string[] {
  const ids: string[] = [];
  const walk = (nodes: TaskTreeNode[]) => {
    for (const node of nodes) {
      ids.push(node.id);
      if (node.children.length > 0 && expandedIds.has(node.id)) {
        walk(node.children);
      }
    }
  };
  walk(tree);
  return ids;
}

/** 收集树中所有拥有子节点的节点 id（用于默认全展开） */
export function collectExpandableIds(tree: TaskTreeNode[]): string[] {
  const ids: string[] = [];
  const walk = (nodes: TaskTreeNode[]) => {
    for (const node of nodes) {
      if (node.children.length > 0) {
        ids.push(node.id);
        walk(node.children);
      }
    }
  };
  walk(tree);
  return ids;
}
