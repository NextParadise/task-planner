import { nanoid } from 'nanoid';
import { db } from './schema';
import type { Project, TaskNode } from '@/types';

export async function createProject(
  name: string,
  description?: string
): Promise<Project> {
  const now = Date.now();
  const rootTaskId = nanoid();
  const projectId = nanoid();

  const project: Project = {
    id: projectId,
    name,
    description,
    rootTaskId,
    createdAt: now,
    updatedAt: now,
  };

  const rootTask: TaskNode = {
    id: rootTaskId,
    projectId,
    parentId: null,
    title: '根任务',
    order: 0,
    status: 'todo',
    linkedResourceIds: [],
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction('rw', db.projects, db.tasks, async () => {
    await db.projects.add(project);
    await db.tasks.add(rootTask);
  });

  return project;
}

export async function deleteProject(id: string): Promise<void> {
  await db.transaction('rw', db.projects, db.tasks, db.resources, async () => {
    await db.tasks.where('projectId').equals(id).delete();
    await db.resources.where('projectId').equals(id).delete();
    await db.projects.delete(id);
  });
}

export async function listProjects(): Promise<Project[]> {
  return await db.projects.orderBy('createdAt').reverse().toArray();
}

export async function getProject(id: string): Promise<Project | undefined> {
  return await db.projects.get(id);
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<Project, 'name' | 'description'>>
): Promise<void> {
  await db.projects.update(id, { ...patch, updatedAt: Date.now() });
}
