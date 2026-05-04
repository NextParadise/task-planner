import { create } from 'zustand';

interface ResourcePreviewState {
  previewResourceId: string | null;
  openPreview: (resourceId: string) => void;
  closePreview: () => void;
}

export const useResourcePreviewStore = create<ResourcePreviewState>((set) => ({
  previewResourceId: null,
  openPreview: (resourceId) => set({ previewResourceId: resourceId }),
  closePreview: () => set({ previewResourceId: null }),
}));
