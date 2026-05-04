import { create } from 'zustand';

const STORAGE_KEY = 'task-planner-mindmap-view';
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.15;

interface MindMapState {
  collapsedIds: Set<string>;
  zoom: number;
  pan: { x: number; y: number };
  selectedView: 'tree' | 'mindmap';

  toggleCollapsed: (taskId: string) => void;
  collapse: (taskId: string) => void;
  expand: (taskId: string) => void;
  expandAll: () => void;
  collapseAll: (taskIds: string[]) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  setPan: (pan: { x: number; y: number }) => void;
  resetPan: () => void;
  setSelectedView: (view: 'tree' | 'mindmap') => void;
  hydrate: () => void;
  persist: () => void;
}

function clampZoom(z: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
}

export const useMindMapStore = create<MindMapState>((set, get) => ({
  collapsedIds: new Set(),
  zoom: 1,
  pan: { x: 40, y: 40 },
  selectedView: 'tree',

  toggleCollapsed: (taskId) => {
    const next = new Set(get().collapsedIds);
    if (next.has(taskId)) next.delete(taskId);
    else next.add(taskId);
    set({ collapsedIds: next });
    get().persist();
  },

  collapse: (taskId) => {
    const next = new Set(get().collapsedIds);
    next.add(taskId);
    set({ collapsedIds: next });
    get().persist();
  },

  expand: (taskId) => {
    const next = new Set(get().collapsedIds);
    next.delete(taskId);
    set({ collapsedIds: next });
    get().persist();
  },

  expandAll: () => {
    set({ collapsedIds: new Set() });
    get().persist();
  },

  collapseAll: (taskIds) => {
    set({ collapsedIds: new Set(taskIds) });
    get().persist();
  },

  setZoom: (zoom) => {
    set({ zoom: clampZoom(zoom) });
    get().persist();
  },

  zoomIn: () => {
    set({ zoom: clampZoom(get().zoom + ZOOM_STEP) });
    get().persist();
  },

  zoomOut: () => {
    set({ zoom: clampZoom(get().zoom - ZOOM_STEP) });
    get().persist();
  },

  resetZoom: () => {
    set({ zoom: 1 });
    get().persist();
  },

  setPan: (pan) => {
    set({ pan });
    get().persist();
  },

  resetPan: () => {
    set({ pan: { x: 40, y: 40 } });
    get().persist();
  },

  setSelectedView: (view) => {
    set({ selectedView: view });
    get().persist();
  },

  hydrate: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      set({
        collapsedIds: new Set(data.collapsedIds ?? []),
        zoom: clampZoom(data.zoom ?? 1),
        pan: data.pan ?? { x: 40, y: 40 },
        selectedView: data.selectedView === 'mindmap' ? 'mindmap' : 'tree',
      });
    } catch { /* ignore */ }
  },

  persist: () => {
    const s = get();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      collapsedIds: [...s.collapsedIds],
      zoom: s.zoom,
      pan: s.pan,
      selectedView: s.selectedView,
    }));
  },
}));
