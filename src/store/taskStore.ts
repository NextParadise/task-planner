import { create } from 'zustand';
import type { TaskNode } from '@/types';
import type { TaskTreeNode } from '@/utils/treeHelper';
import {
  flatToTree,
  collectExpandableIds,
  collectDescendantIds,
} from '@/utils/treeHelper';
import * as taskDb from '@/db/taskDb';
import { useReminderStore } from './reminderStore';

interface TaskState {
  tree: TaskTreeNode[];
  flat: TaskNode[];
  currentProjectId: string | null;
  expandedIds: Set<string>;
  editingId: string | null;
  selectedTaskId: string | null;
  loading: boolean;

  loadTree: (projectId: string) => Promise<void>;
  addChildTask: (parentId: string) => Promise<void>;
  addSiblingTask: (siblingId: string) => Promise<void>;
  updateTaskTitle: (id: string, title: string) => Promise<void>;
  updateTaskField: (
    id: string,
    patch: Partial<Omit<TaskNode, 'id' | 'projectId' | 'createdAt'>>
  ) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  selectTask: (id: string | null) => void;
  toggleExpand: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  setEditingId: (id: string | null) => void;
  linkResource: (taskId: string, resourceId: string) => Promise<void>;
  unlinkResource: (taskId: string, resourceId: string) => Promise<void>;
  updateTaskSchedule: (
    id: string,
    schedulePatch: Partial<NonNullable<TaskNode['schedule']>>
  ) => Promise<void>;
  moveTask: (
    taskId: string,
    newParentId: string | null,
    newIndex: number
  ) => Promise<void>;
}

async function refreshTree(
  projectId: string,
  prevExpanded: Set<string>
) {
  const flat = await taskDb.listTasksByProject(projectId);
  const tree = flatToTree(flat);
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
  selectedTaskId: null,
  loading: false,

  loadTree: async (projectId) => {
    // 切换项目时清空选中
    set({ loading: true, currentProjectId: projectId, selectedTaskId: null });
    const flat = await taskDb.listTasksByProject(projectId);
    const tree = flatToTree(flat);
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

    const newExpanded = new Set(expandedIds);
    newExpanded.add(parentId);

    const { tree, flat, expandedIds: refreshed } = await refreshTree(
      currentProjectId,
      newExpanded
    );
    for (const id of newExpanded) refreshed.add(id);

    set({
      tree,
      flat,
      expandedIds: refreshed,
      editingId: task.id,
      selectedTaskId: task.id,
    });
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
    set({ ...result, editingId: task.id, selectedTaskId: task.id });
  },

  updateTaskTitle: async (id, title) => {
    const { currentProjectId, expandedIds } = get();
    if (!currentProjectId) return;

    await taskDb.updateTask(id, { title });
    const result = await refreshTree(currentProjectId, expandedIds);
    set({ ...result, editingId: null });
  },

  updateTaskField: async (id, patch) => {
    const { currentProjectId, expandedIds } = get();
    if (!currentProjectId) return;

    await taskDb.updateTask(id, patch);
    const result = await refreshTree(currentProjectId, expandedIds);
    set(result);

    // schedule 变更时刷新提醒
    if ('schedule' in patch || 'status' in patch) {
      await useReminderStore.getState().refresh(currentProjectId);
    }
  },

  deleteTask: async (id) => {
    const { currentProjectId, expandedIds, selectedTaskId, flat } = get();
    if (!currentProjectId) return;

    // 若删除的是选中节点或其祖先，清空选中
    let clearSelected = false;
    if (selectedTaskId) {
      const descendants = collectDescendantIds(flat, id);
      if (selectedTaskId === id || descendants.includes(selectedTaskId)) {
        clearSelected = true;
      }
    }

    await taskDb.deleteTask(id);
    const result = await refreshTree(currentProjectId, expandedIds);
    set({ ...result, ...(clearSelected ? { selectedTaskId: null } : {}) });
  },

  selectTask: (id) => set({ selectedTaskId: id }),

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

  linkResource: async (taskId, resourceId) => {
    const { currentProjectId, expandedIds, flat } = get();
    if (!currentProjectId) return;
    const task = flat.find((t) => t.id === taskId);
    if (!task) return;
    if (task.linkedResourceIds.includes(resourceId)) return;
    await taskDb.updateTask(taskId, {
      linkedResourceIds: [...task.linkedResourceIds, resourceId],
    });
    const result = await refreshTree(currentProjectId, expandedIds);
    set(result);
  },

  unlinkResource: async (taskId, resourceId) => {
    const { currentProjectId, expandedIds, flat } = get();
    if (!currentProjectId) return;
    const task = flat.find((t) => t.id === taskId);
    if (!task) return;
    await taskDb.updateTask(taskId, {
      linkedResourceIds: task.linkedResourceIds.filter((r) => r !== resourceId),
    });
    const result = await refreshTree(currentProjectId, expandedIds);
    set(result);
  },

  updateTaskSchedule: async (id, schedulePatch) => {
    const { currentProjectId, expandedIds, flat } = get();
    if (!currentProjectId) return;
    const task = flat.find((t) => t.id === id);
    if (!task) return;

    const merged = { ...task.schedule, ...schedulePatch };
    // 清除 undefined 值的字段
    const schedule: NonNullable<TaskNode['schedule']> = {};
    if (merged.startAt !== undefined) schedule.startAt = merged.startAt;
    if (merged.endAt !== undefined) schedule.endAt = merged.endAt;
    if (merged.estimatedMinutes !== undefined)
      schedule.estimatedMinutes = merged.estimatedMinutes;
    if (merged.reminderAt !== undefined) schedule.reminderAt = merged.reminderAt;

    await taskDb.updateTask(id, { schedule });
    const result = await refreshTree(currentProjectId, expandedIds);
    set(result);
    await useReminderStore.getState().refresh(currentProjectId);
  },

  moveTask: async (taskId, newParentId, newIndex) => {
    const { currentProjectId, expandedIds } = get();
    if (!currentProjectId) return;
    try {
      await taskDb.moveTask({ taskId, newParentId, newIndex });
      // 确保新 parent 展开
      if (newParentId) {
        const next = new Set(expandedIds);
        next.add(newParentId);
        const result = await refreshTree(currentProjectId, next);
        for (const id of next) result.expandedIds.add(id);
        set(result);
      } else {
        const result = await refreshTree(currentProjectId, expandedIds);
        set(result);
      }
    } catch (err) {
      console.error('moveTask failed:', err);
    }
  },
}));
