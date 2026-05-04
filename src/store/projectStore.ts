import { create } from 'zustand';
import type { Project } from '@/types';
import * as projectDb from '@/db/projectDb';

interface ProjectState {
  projects: Project[];
  loading: boolean;
  loadProjects: () => Promise<void>;
  createProject: (name: string, description?: string) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  updateProject: (
    id: string,
    patch: Partial<Pick<Project, 'name' | 'description'>>
  ) => Promise<void>;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  loading: false,

  loadProjects: async () => {
    set({ loading: true });
    const projects = await projectDb.listProjects();
    set({ projects, loading: false });
  },

  createProject: async (name, description) => {
    const project = await projectDb.createProject(name, description);
    const projects = await projectDb.listProjects();
    set({ projects });
    return project;
  },

  deleteProject: async (id) => {
    await projectDb.deleteProject(id);
    const projects = await projectDb.listProjects();
    set({ projects });
  },

  updateProject: async (id, patch) => {
    await projectDb.updateProject(id, patch);
    const projects = await projectDb.listProjects();
    set({ projects });
  },
}));
