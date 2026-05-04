import { nanoid } from 'nanoid';
import { db } from './schema';
import type { Resource, ResourceType } from '@/types';

export async function createResource(
  input: Omit<Resource, 'id' | 'createdAt'>
): Promise<Resource> {
  const resource: Resource = {
    ...input,
    id: nanoid(),
    createdAt: Date.now(),
  };
  await db.resources.add(resource);
  return resource;
}

export async function getResource(
  id: string
): Promise<Resource | undefined> {
  return await db.resources.get(id);
}

export async function updateResource(
  id: string,
  patch: Partial<Omit<Resource, 'id' | 'projectId' | 'createdAt'>>
): Promise<void> {
  await db.resources.update(id, patch);
}

/** 删除资源，并清理所有任务的 linkedResourceIds 引用 */
export async function deleteResource(id: string): Promise<void> {
  await db.transaction('rw', db.resources, db.tasks, async () => {
    const tasks = await db.tasks.toArray();
    for (const task of tasks) {
      if (task.linkedResourceIds.includes(id)) {
        await db.tasks.update(task.id, {
          linkedResourceIds: task.linkedResourceIds.filter((r) => r !== id),
        });
      }
    }
    await db.resources.delete(id);
  });
}

export async function listResourcesByProject(
  projectId: string
): Promise<Resource[]> {
  const list = await db.resources
    .where('projectId')
    .equals(projectId)
    .toArray();
  list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

export async function listResourcesByIds(
  ids: string[]
): Promise<Resource[]> {
  if (ids.length === 0) return [];
  return await db.resources.where('id').anyOf(ids).toArray();
}

/** 模糊搜索：在 title/description/tags 中查找关键词 */
export async function searchResources(
  projectId: string,
  keyword: string,
  type?: ResourceType
): Promise<Resource[]> {
  let collection = db.resources.where('projectId').equals(projectId);
  let results = await collection.toArray();

  if (type) {
    results = results.filter((r) => r.type === type);
  }

  if (keyword) {
    const kw = keyword.toLowerCase();
    results = results.filter(
      (r) =>
        r.title.toLowerCase().includes(kw) ||
        (r.description ?? '').toLowerCase().includes(kw) ||
        r.tags.some((t) => t.toLowerCase().includes(kw))
    );
  }

  results.sort((a, b) => b.createdAt - a.createdAt);
  return results;
}
