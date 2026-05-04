import { create } from 'zustand';
import { db } from '@/db/schema';
import type { TaskNode } from '@/types';

// 浏览器 setTimeout 最大延迟约 24.8 天
const MAX_TIMEOUT_MS = 2_147_483_647;

interface ReminderState {
  activeTimers: Record<string, number>;
  notifiedTaskIds: Set<string>;
  running: boolean;

  start: (projectId?: string) => Promise<void>;
  stop: () => void;
  refresh: (projectId?: string) => Promise<void>;
  notifyTask: (task: TaskNode) => void;
}

export const useReminderStore = create<ReminderState>((set, get) => ({
  activeTimers: {},
  notifiedTaskIds: new Set(),
  running: false,

  start: async (projectId) => {
    // 先清旧 timer，防止 StrictMode 或重复调用
    get().stop();

    let tasks: TaskNode[];
    if (projectId) {
      tasks = await db.tasks.where('projectId').equals(projectId).toArray();
    } else {
      tasks = await db.tasks.toArray();
    }

    const now = Date.now();
    const newTimers: Record<string, number> = {};
    const { notifiedTaskIds } = get();
    const newNotified = new Set(notifiedTaskIds);

    for (const task of tasks) {
      const reminderAt = task.schedule?.reminderAt;
      if (!reminderAt) continue;
      if (task.status === 'done') continue;

      if (reminderAt <= now) {
        // 已过时间：如果未通知过则立即通知
        if (!newNotified.has(task.id)) {
          get().notifyTask(task);
          newNotified.add(task.id);
        }
      } else {
        const delay = reminderAt - now;
        if (delay > MAX_TIMEOUT_MS) continue;

        const timerId = window.setTimeout(() => {
          get().notifyTask(task);
          set((s) => ({
            notifiedTaskIds: new Set(s.notifiedTaskIds).add(task.id),
          }));
        }, delay);
        newTimers[task.id] = timerId;
      }
    }

    set({
      activeTimers: newTimers,
      notifiedTaskIds: newNotified,
      running: true,
    });
  },

  stop: () => {
    const { activeTimers } = get();
    for (const timerId of Object.values(activeTimers)) {
      window.clearTimeout(timerId);
    }
    set({ activeTimers: {}, running: false });
  },

  refresh: async (projectId) => {
    await get().start(projectId);
  },

  notifyTask: (task) => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      const n = new Notification('任务提醒', {
        body: task.title,
        icon: '/favicon.svg',
      });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    } else {
      console.info(`[提醒] ${task.title}`);
    }
  },
}));
