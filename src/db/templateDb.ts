import { nanoid } from 'nanoid';
import { db } from './schema';
import * as taskDb from './taskDb';
import type { TaskTemplate, TaskTemplateNode } from '@/types';

export async function createTemplate(
  input: Omit<TaskTemplate, 'id' | 'createdAt' | 'updatedAt'>
): Promise<TaskTemplate> {
  const now = Date.now();
  const template: TaskTemplate = {
    ...input,
    id: nanoid(),
    createdAt: now,
    updatedAt: now,
  };
  await db.templates.add(template as unknown as Parameters<typeof db.templates.add>[0]);
  return template;
}

export async function listTemplates(): Promise<TaskTemplate[]> {
  const rows = await db.templates.orderBy('createdAt').reverse().toArray();
  return rows as unknown as TaskTemplate[];
}

export async function deleteTemplate(id: string): Promise<void> {
  await db.templates.delete(id);
}

export async function updateTemplate(
  id: string,
  patch: Partial<Omit<TaskTemplate, 'id' | 'createdAt'>>
): Promise<void> {
  await db.templates.update(id, { ...patch, updatedAt: Date.now() });
}

/** 从任务及其子树创建模板 */
export async function createTemplateFromTask(
  taskId: string
): Promise<TaskTemplate> {
  const allTasks = await db.tasks.toArray();
  const root = allTasks.find((t) => t.id === taskId);
  if (!root) throw new Error('任务不存在');

  function buildNodes(parentId: string): TaskTemplateNode[] {
    const children = allTasks
      .filter((t) => t.parentId === parentId)
      .sort((a, b) => a.order - b.order);
    return children.map((c) => ({
      title: c.title,
      description: c.description,
      status: c.status,
      children: buildNodes(c.id),
    }));
  }

  const nodes: TaskTemplateNode[] = [
    {
      title: root.title,
      description: root.description,
      status: root.status,
      children: buildNodes(root.id),
    },
  ];

  return createTemplate({ name: root.title, description: root.description, nodes });
}

/** 将模板插入到项目中 */
export async function insertTemplateIntoProject(
  templateId: string,
  projectId: string,
  parentId: string | null = null
): Promise<void> {
  const raw = await db.templates.get(templateId);
  if (!raw) throw new Error('模板不存在');
  const template = raw as unknown as TaskTemplate;

  const siblings = await db.tasks
    .where('projectId')
    .equals(projectId)
    .filter((t) => t.parentId === parentId)
    .toArray();
  const nextOrder = siblings.length > 0
    ? Math.max(...siblings.map((s) => s.order)) + 1
    : 0;

  async function insertNodes(
    nodes: TaskTemplateNode[],
    pId: string | null,
    startOrder: number
  ) {
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const task = await taskDb.createTask({
        projectId,
        parentId: pId,
        title: node.title,
        order: startOrder + i,
      });
      if (node.description) {
        await taskDb.updateTask(task.id, { description: node.description });
      }
      if (node.children && node.children.length > 0) {
        await insertNodes(node.children, task.id, 0);
      }
    }
  }

  await insertNodes(template.nodes, parentId, nextOrder);
}

/** 统计模板节点数 */
export function countTemplateNodes(nodes: TaskTemplateNode[]): number {
  let count = 0;
  for (const n of nodes) {
    count += 1;
    if (n.children) count += countTemplateNodes(n.children);
  }
  return count;
}
