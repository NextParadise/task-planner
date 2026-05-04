import type { TaskNode } from '@/types';

export type DropPosition = 'top' | 'body' | 'bottom' | 'root';

export interface ParsedDropTarget {
  type: 'task' | 'root';
  taskId?: string;
  position: DropPosition;
}

/** 解析 drop zone id */
export function parseDropId(id: string): ParsedDropTarget | null {
  if (id === 'root:bottom') {
    return { type: 'root', position: 'root' };
  }
  const parts = id.split(':');
  if (parts.length !== 3 || parts[0] !== 'task') return null;
  const position = parts[2];
  if (!['top', 'body', 'bottom'].includes(position)) return null;
  return { type: 'task', taskId: parts[1], position: position as DropPosition };
}

/** 同步收集所有后代 id（从扁平数组） */
export function collectDescendantIdsSync(
  flat: TaskNode[],
  rootId: string
): Set<string> {
  const childrenMap = new Map<string, string[]>();
  for (const node of flat) {
    if (node.parentId !== null) {
      const list = childrenMap.get(node.parentId) ?? [];
      list.push(node.id);
      childrenMap.set(node.parentId, list);
    }
  }
  const result = new Set<string>();
  const queue = childrenMap.get(rootId) ?? [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    result.add(current);
    const kids = childrenMap.get(current);
    if (kids) queue.push(...kids);
  }
  return result;
}

/** 判断是否为非法 drop 目标 */
export function isInvalidDrop(
  activeTaskId: string,
  targetTaskId: string | undefined,
  flat: TaskNode[]
): boolean {
  if (!targetTaskId) return false;
  if (activeTaskId === targetTaskId) return true;
  const descendants = collectDescendantIdsSync(flat, activeTaskId);
  return descendants.has(targetTaskId);
}
