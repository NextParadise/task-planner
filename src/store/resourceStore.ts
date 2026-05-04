import { create } from 'zustand';
import type { Resource, ResourceType } from '@/types';
import * as resourceDb from '@/db/resourceDb';
import { useTaskStore } from './taskStore';

interface ResourceState {
  resources: Resource[];
  currentProjectId: string | null;
  keyword: string;
  typeFilter: ResourceType | 'all';
  loading: boolean;

  loadResources: (projectId: string) => Promise<void>;
  addResource: (input: Omit<Resource, 'id' | 'createdAt'>) => Promise<Resource>;
  updateResource: (
    id: string,
    patch: Partial<Omit<Resource, 'id' | 'projectId' | 'createdAt'>>
  ) => Promise<void>;
  deleteResource: (id: string) => Promise<void>;
  setKeyword: (k: string) => void;
  setTypeFilter: (t: ResourceType | 'all') => void;
  getFilteredResources: () => Resource[];
}

export const useResourceStore = create<ResourceState>((set, get) => ({
  resources: [],
  currentProjectId: null,
  keyword: '',
  typeFilter: 'all',
  loading: false,

  loadResources: async (projectId) => {
    set({ loading: true, currentProjectId: projectId });
    const resources = await resourceDb.listResourcesByProject(projectId);
    set({ resources, loading: false });
  },

  addResource: async (input) => {
    const resource = await resourceDb.createResource(input);
    const { currentProjectId } = get();
    if (currentProjectId) {
      const resources = await resourceDb.listResourcesByProject(currentProjectId);
      set({ resources });
    }
    return resource;
  },

  updateResource: async (id, patch) => {
    await resourceDb.updateResource(id, patch);
    const { currentProjectId } = get();
    if (currentProjectId) {
      const resources = await resourceDb.listResourcesByProject(currentProjectId);
      set({ resources });
    }
  },

  deleteResource: async (id) => {
    await resourceDb.deleteResource(id);
    const { currentProjectId } = get();
    if (currentProjectId) {
      const resources = await resourceDb.listResourcesByProject(currentProjectId);
      set({ resources });
      // 刷新任务树（linkedResourceIds 可能变了）
      const taskStore = useTaskStore.getState();
      await taskStore.loadTree(currentProjectId);
    }
  },

  setKeyword: (keyword) => set({ keyword }),
  setTypeFilter: (typeFilter) => set({ typeFilter }),

  getFilteredResources: () => {
    const { resources, keyword, typeFilter } = get();
    let filtered = resources;
    if (typeFilter !== 'all') {
      filtered = filtered.filter((r) => r.type === typeFilter);
    }
    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(kw) ||
          (r.description ?? '').toLowerCase().includes(kw) ||
          r.tags.some((t) => t.toLowerCase().includes(kw))
      );
    }
    return filtered;
  },
}));
