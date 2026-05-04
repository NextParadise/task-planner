export type TaskStatus = 'todo' | 'doing' | 'done' | 'paused';
export type ResourceType = 'file' | 'link' | 'note';

export interface Project {
  id: string;
  name: string;
  description?: string;
  rootTaskId: string;
  createdAt: number;
  updatedAt: number;
}

export interface TaskNode {
  id: string;
  projectId: string;
  parentId: string | null;
  title: string;
  description?: string;
  order: number;
  status: TaskStatus;
  linkedResourceIds: string[];
  schedule?: {
    startAt?: number;
    endAt?: number;
    estimatedMinutes?: number;
    reminderAt?: number;
  };
  createdAt: number;
  updatedAt: number;
}

export interface Resource {
  id: string;
  projectId: string;
  type: ResourceType;
  title: string;
  description?: string;
  tags: string[];
  fileBlob?: Blob;
  fileName?: string;
  url?: string;
  noteContent?: string;
  createdAt: number;
}

export interface TaskTemplate {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  nodes: TaskTemplateNode[];
}

export interface TaskTemplateNode {
  title: string;
  description?: string;
  status?: TaskStatus;
  children?: TaskTemplateNode[];
}
