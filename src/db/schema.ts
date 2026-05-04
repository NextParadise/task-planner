import Dexie, { type Table } from 'dexie';
import type { Project, TaskNode, Resource } from '@/types';

export class AppDB extends Dexie {
  projects!: Table<Project, string>;
  tasks!: Table<TaskNode, string>;
  resources!: Table<Resource, string>;

  constructor() {
    super('TaskPlannerDB');
    this.version(1).stores({
      projects: 'id, name, createdAt',
      tasks: 'id, projectId, parentId, status, [projectId+parentId]',
      resources: 'id, projectId, type, *tags',
    });
  }
}

export const db = new AppDB();
