import Dexie, { type Table } from 'dexie';
import type { Project, TaskNode, Resource } from '@/types';

// Dexie 无法处理递归类型的深层解析，模板表用简化类型
interface TemplateRow {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  nodes: unknown[];
}

export class AppDB extends Dexie {
  projects!: Table<Project, string>;
  tasks!: Table<TaskNode, string>;
  resources!: Table<Resource, string>;
  templates!: Table<TemplateRow, string>;

  constructor() {
    super('TaskPlannerDB');
    this.version(1).stores({
      projects: 'id, name, createdAt',
      tasks: 'id, projectId, parentId, status, [projectId+parentId]',
      resources: 'id, projectId, type, *tags',
    });
    this.version(2).stores({
      projects: 'id, name, createdAt',
      tasks: 'id, projectId, parentId, status, [projectId+parentId]',
      resources: 'id, projectId, type, *tags',
      templates: 'id, name, createdAt',
    });
  }
}

export const db = new AppDB();
