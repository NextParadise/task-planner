import { nanoid } from 'nanoid';
import { db } from './schema';
import type { TaskNode } from '@/types';

interface CreateTaskInput {
  projectId: string;
  parentId: string | null;
  title: string;
  order?: number;
}

/** 创建任务，order 不传则取同级最大 order + 1 */
export async function createTask(input: CreateTaskInput): Promise<TaskNode> {
  const now = Date.now();
  let order = input.order;

  if (order === undefined) {
    const siblings = await db.tasks
      .where('[projectId+parentId]')
      .equals([input.projectId, input.parentId ?? ''])
      .toArray();

    // parentId 为 null 时 Dexie 复合索引存的是空字符串，需要补查
    const siblingsNull =
      input.parentId === null
        ? await db.tasks
            .where({ projectId: input.projectId, parentId: null as unknown as string })
            .toArray()
        : [];

    const all = [...siblings, ...siblingsNull];
    const uniqueMap = new Map(all.map((t) => [t.id, t]));
    const maxOrder = Math.max(0, ...[...uniqueMap.values()].map((t) => t.order));
    order = maxOrder + 1;
  }

  const task: TaskNode = {
    id: nanoid(),
    projectId: input.projectId,
    parentId: input.parentId,
    title: input.title,
    order,
    status: 'todo',
    linkedResourceIds: [],
    createdAt: now,
    updatedAt: now,
  };

  await db.tasks.add(task);
  return task;
}

export async function getTask(id: string): Promise<TaskNode | undefined> {
  return await db.tasks.get(id);
}

export async function updateTask(
  id: string,
  patch: Partial<Omit<TaskNode, 'id' | 'projectId' | 'createdAt'>>
): Promise<void> {
  await db.tasks.update(id, { ...patch, updatedAt: Date.now() });
}

/** 级联删除节点及其所有子孙 */
export async function deleteTask(id: string): Promise<void> {
  const projectTasks = await db.tasks.where('id').equals(id).first();
  if (!projectTasks) return;

  const allTasks = await db.tasks
    .where('projectId')
    .equals(projectTasks.projectId)
    .toArray();

  const descendantIds = collectDescendantIdsFromFlat(allTasks, id);
  const toDelete = [id, ...descendantIds];

  await db.tasks.bulkDelete(toDelete);
}

/** 返回项目的所有任务（扁平，按 parentId + order 排序） */
export async function listTasksByProject(
  projectId: string
): Promise<TaskNode[]> {
  const tasks = await db.tasks.where('projectId').equals(projectId).toArray();
  tasks.sort((a, b) => {
    if (a.parentId !== b.parentId) {
      if (a.parentId === null) return -1;
      if (b.parentId === null) return 1;
      return a.parentId.localeCompare(b.parentId);
    }
    return a.order - b.order;
  });
  return tasks;
}

/** 批量更新 parentId + order（为拖拽预留） */
export async function reorderTasks(
  updates: { id: string; parentId: string | null; order: number }[]
): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', db.tasks, async () => {
    for (const u of updates) {
      await db.tasks.update(u.id, {
        parentId: u.parentId,
        order: u.order,
        updatedAt: now,
      });
    }
  });
}

/** 内部辅助：从扁平数组收集后代 id */
function collectDescendantIdsFromFlat(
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

/** 移动任务到新位置，防止循环父子 */
export async function moveTask(input: {
  taskId: string;
  newParentId: string | null;
  newIndex: number;
}): Promise<void> {
  const { taskId, newParentId, newIndex } = input;
  const task = await db.tasks.get(taskId);
  if (!task) return;

  // 防止移到自己的子孙下
  if (newParentId !== null) {
    const allTasks = await db.tasks.where('projectId').equals(task.projectId).toArray();
    const descendants = collectDescendantIdsFromFlat(allTasks, taskId);
    if (descendants.includes(newParentId) || newParentId === taskId) {
      throw new Error('不能将任务移动到自己的子孙节点下');
    }
  }

  const now = Date.now();
  await db.transaction('rw', db.tasks, async () => {
    // 从旧 parent 移除并重排
    const oldSiblings = await db.tasks
      .where('projectId').equals(task.projectId)
      .filter((t) => t.parentId === task.parentId && t.id !== taskId)
      .toArray();
    oldSiblings.sort((a, b) => a.order - b.order);
    for (let i = 0; i < oldSiblings.length; i++) {
      await db.tasks.update(oldSiblings[i].id, { order: i, updatedAt: now });
    }

    // 获取新 parent 的子节点（不含被移动的）
    const newSiblings = await db.tasks
      .where('projectId').equals(task.projectId)
      .filter((t) => t.parentId === newParentId && t.id !== taskId)
      .toArray();
    newSiblings.sort((a, b) => a.order - b.order);

    // 插入到 newIndex
    const clamped = Math.max(0, Math.min(newIndex, newSiblings.length));
    newSiblings.splice(clamped, 0, task);

    for (let i = 0; i < newSiblings.length; i++) {
      if (newSiblings[i].id === taskId) {
        await db.tasks.update(newSiblings[i].id, {
          order: i,
          parentId: newParentId,
          updatedAt: now,
        });
      } else {
        await db.tasks.update(newSiblings[i].id, { order: i, updatedAt: now });
      }
    }
  });
}
