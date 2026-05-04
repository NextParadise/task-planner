import { create } from 'zustand';
import type { TaskNode } from '@/types';
import type { TaskTreeNode } from '@/utils/treeHelper';
import { flatToTree, collectExpandableIds } from '@/utils/treeHelper';
import * as taskDb from '@/db/taskDb';

interface TaskState {
  tree: TaskTreeNode[];
  flat: TaskNode[];
  currentProjectId: string | null;
  expandedIds: Set<string>;
  editingId: string | null;
  selectedId: string | null;
  loading: boolean;

  loadTree: (projectId: string) => Promise<void>;
  addChildTask: (parentId: string) => Promise<void>;
  addSiblingTask: (siblingId: string) => Promise<void>;
  updateTaskTitle: (id: string, title: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleExpand: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  setEditingId: (id: string | null) => void;
  setSelectedId: (id: string | null) => void;
}

/** 内部辅助：重新从 DB 加载并刷新 state */
async function refreshTree(
  projectId: string,
  prevExpanded: Set<string>
) {
  const flat = await taskDb.listTasksByProject(projectId);
  const tree = flatToTree(flat);
  // 保留之前的展开状态，新节点默认展开
  const allExpandable = new Set(collectExpandableIds(tree));
  const expandedIds = new Set<string>();
  for (const id of allExpandable) {
    if (prevExpanded.has(id) || !prevExpanded.size) {
      expandedIds.add(id);
    }
  }
  return { tree, flat, expandedIds };
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tree: [],
  flat: [],
  currentProjectId: null,
  expandedIds: new Set<string>(),
  editingId: null,
  selectedId: null,
  loading: false,

  loadTree: async (projectId) => {
    set({ loading: true, currentProjectId: projectId });
    const flat = await taskDb.listTasksByProject(projectId);
    const tree = flatToTree(flat);
    // 首次加载全展开
    const expandedIds = new Set(collectExpandableIds(tree));
    set({ tree, flat, expandedIds, loading: false });
  },

  addChildTask: async (parentId) => {
    const { currentProjectId, expandedIds } = get();
    if (!currentProjectId) return;

    const task = await taskDb.createTask({
      projectId: currentProjectId,
      parentId,
      title: '新任务',
    });

    // 确保父节点展开
    const newExpanded = new Set(expandedIds);
    newExpanded.add(parentId);

    const { tree, flat, expandedIds: refreshed } = await refreshTree(
      currentProjectId,
      newExpanded
    );
    // 合并：保留手动展开的父节点
    for (const id of newExpanded) refreshed.add(id);

    set({ tree, flat, expandedIds: refreshed, editingId: task.id });
  },

  addSiblingTask: async (siblingId) => {
    const { currentProjectId, flat, expandedIds } = get();
    if (!currentProjectId) return;

    const sibling = flat.find((t) => t.id === siblingId);
    if (!sibling) return;

    const task = await taskDb.createTask({
      projectId: currentProjectId,
      parentId: sibling.parentId,
      title: '新任务',
    });

    const result = await refreshTree(currentProjectId, expandedIds);
    set({ ...result, editingId: task.id });
  },

  updateTaskTitle: async (id, title) => {
    const { currentProjectId, expandedIds } = get();
    if (!currentProjectId) return;

    await taskDb.updateTask(id, { title });
    const result = await refreshTree(currentProjectId, expandedIds);
    set({ ...result, editingId: null });
  },

  deleteTask: async (id) => {
    const { currentProjectId, expandedIds } = get();
    if (!currentProjectId) return;

    await taskDb.deleteTask(id);
    const result = await refreshTree(currentProjectId, expandedIds);
    set(result);
  },

  toggleExpand: (id) => {
    const { expandedIds } = get();
    const next = new Set(expandedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    set({ expandedIds: next });
  },

  expandAll: () => {
    const { tree } = get();
    set({ expandedIds: new Set(collectExpandableIds(tree)) });
  },

  collapseAll: () => {
    set({ expandedIds: new Set<string>() });
  },

  setEditingId: (id) => set({ editingId: id }),

  setSelectedId: (id) => set({ selectedId: id }),
}));
