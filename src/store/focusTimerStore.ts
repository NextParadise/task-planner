import { create } from 'zustand';
import { useReminderStore } from './reminderStore';

const STORAGE_KEY = 'task-planner-focus-timer';

type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak' | 'countdown';

const MODE_DURATIONS: Record<TimerMode, number> = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
  countdown: 25 * 60,
};

interface FocusTimerState {
  taskId: string | null;
  taskTitle: string;
  mode: TimerMode;
  durationSeconds: number;
  remainingSeconds: number;
  running: boolean;
  startedAt: number | null;
  pausedAt: number | null;
  completedCount: number;

  bindTask: (taskId: string, taskTitle: string) => void;
  setMode: (mode: TimerMode) => void;
  setCustomMinutes: (minutes: number) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  tick: () => void;
  complete: () => void;
  hydrateFromLocalStorage: () => void;
  persistToLocalStorage: () => void;
}

export const useFocusTimerStore = create<FocusTimerState>((set, get) => ({
  taskId: null,
  taskTitle: '',
  mode: 'pomodoro',
  durationSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  running: false,
  startedAt: null,
  pausedAt: null,
  completedCount: 0,

  bindTask: (taskId, taskTitle) => {
    set({ taskId, taskTitle });
    get().persistToLocalStorage();
  },

  setMode: (mode) => {
    const duration =
      mode === 'countdown' ? get().durationSeconds : MODE_DURATIONS[mode];
    set({
      mode,
      durationSeconds: duration,
      remainingSeconds: duration,
      running: false,
      startedAt: null,
      pausedAt: null,
    });
    get().persistToLocalStorage();
  },

  setCustomMinutes: (minutes) => {
    const seconds = Math.max(1, Math.round(minutes * 60));
    set({
      mode: 'countdown',
      durationSeconds: seconds,
      remainingSeconds: seconds,
      running: false,
      startedAt: null,
      pausedAt: null,
    });
    get().persistToLocalStorage();
  },

  start: () => {
    const { remainingSeconds } = get();
    if (remainingSeconds <= 0) return;
    set({
      running: true,
      startedAt: Date.now(),
      pausedAt: null,
      durationSeconds: remainingSeconds,
    });
    get().persistToLocalStorage();
  },

  pause: () => {
    const { running, startedAt, durationSeconds } = get();
    if (!running || !startedAt) return;
    const elapsed = Math.floor((Date.now() - startedAt) / 1000);
    const remaining = Math.max(0, durationSeconds - elapsed);
    set({
      running: false,
      remainingSeconds: remaining,
      startedAt: null,
      pausedAt: Date.now(),
    });
    get().persistToLocalStorage();
  },

  reset: () => {
    const { mode } = get();
    const duration =
      mode === 'countdown' ? get().durationSeconds : MODE_DURATIONS[mode];
    set({
      remainingSeconds: duration,
      durationSeconds: duration,
      running: false,
      startedAt: null,
      pausedAt: null,
    });
    get().persistToLocalStorage();
  },

  tick: () => {
    const { running, startedAt, durationSeconds } = get();
    if (!running || !startedAt) return;
    const elapsed = Math.floor((Date.now() - startedAt) / 1000);
    const remaining = Math.max(0, durationSeconds - elapsed);
    set({ remainingSeconds: remaining });
    if (remaining <= 0) {
      get().complete();
    }
  },

  complete: () => {
    const { taskId, taskTitle, completedCount } = get();
    set({
      running: false,
      remainingSeconds: 0,
      startedAt: null,
      completedCount: completedCount + 1,
    });
    useReminderStore.getState().notifyCustom({
      title: '专注完成',
      message: taskTitle
        ? `「${taskTitle}」的计时已结束`
        : '倒计时已结束',
      taskId: taskId ?? undefined,
    });
    get().persistToLocalStorage();
  },

  persistToLocalStorage: () => {
    const s = get();
    const data = {
      taskId: s.taskId,
      taskTitle: s.taskTitle,
      mode: s.mode,
      durationSeconds: s.durationSeconds,
      remainingSeconds: s.remainingSeconds,
      running: s.running,
      startedAt: s.startedAt,
      completedCount: s.completedCount,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  hydrateFromLocalStorage: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      set({
        taskId: data.taskId ?? null,
        taskTitle: data.taskTitle ?? '',
        mode: data.mode ?? 'pomodoro',
        durationSeconds: data.durationSeconds ?? 25 * 60,
        remainingSeconds: data.remainingSeconds ?? 25 * 60,
        running: data.running ?? false,
        startedAt: data.startedAt ?? null,
        completedCount: data.completedCount ?? 0,
      });
      // 如果恢复时发现 running=true 且时间已过，立即 complete
      if (data.running && data.startedAt) {
        const elapsed = Math.floor((Date.now() - data.startedAt) / 1000);
        const remaining = Math.max(0, (data.durationSeconds ?? 0) - elapsed);
        if (remaining <= 0) {
          get().complete();
        } else {
          set({ remainingSeconds: remaining });
        }
      }
    } catch {
      // ignore
    }
  },
}));
