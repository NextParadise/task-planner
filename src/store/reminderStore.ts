import { create } from 'zustand';
import { nanoid } from 'nanoid';
import { db } from '@/db/schema';
import { playBeep } from '@/utils/audioHelper';
import type { TaskNode } from '@/types';

const MAX_TIMEOUT_MS = 2_147_483_647;

interface ReminderToast {
  id: string;
  taskId?: string;
  title: string;
  message: string;
  createdAt: number;
}

interface ReminderState {
  activeTimers: Record<string, number>;
  notifiedTaskIds: Set<string>;
  running: boolean;
  reminderToasts: ReminderToast[];

  start: (projectId?: string) => Promise<void>;
  stop: () => void;
  refresh: (projectId?: string) => Promise<void>;
  notifyTask: (task: TaskNode) => void;
  notifyCustom: (input: {
    title: string;
    message: string;
    taskId?: string;
  }) => void;
  pushReminderToast: (input: {
    taskId?: string;
    title: string;
    message: string;
  }) => void;
  dismissToast: (id: string) => void;
}

export const useReminderStore = create<ReminderState>((set, get) => ({
  activeTimers: {},
  notifiedTaskIds: new Set(),
  running: false,
  reminderToasts: [],

  start: async (projectId) => {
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
    // 浏览器通知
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
    }
    // 页面内提醒（无论权限如何都显示）
    get().pushReminderToast({
      taskId: task.id,
      title: task.title,
      message: '任务提醒时间到了',
    });
    playBeep();
  },

  notifyCustom: (input) => {
    get().pushReminderToast(input);
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      const n = new Notification(input.title, {
        body: input.message,
        icon: '/favicon.svg',
      });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    }
    playBeep();
  },

  pushReminderToast: (input) => {
    const toast: ReminderToast = {
      id: nanoid(),
      ...input,
      createdAt: Date.now(),
    };
    set((s) => ({ reminderToasts: [...s.reminderToasts, toast] }));
  },

  dismissToast: (id) => {
    set((s) => ({
      reminderToasts: s.reminderToasts.filter((t) => t.id !== id),
    }));
  },
}));
