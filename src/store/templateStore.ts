import { create } from 'zustand';
import type { TaskTemplate } from '@/types';
import * as templateDb from '@/db/templateDb';

const BUILT_IN_TEMPLATES: Omit<TaskTemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: '阅读一本书',
    description: '系统阅读一本书的完整流程',
    nodes: [
      { title: '阅读一本书', children: [
        { title: '选择书籍' },
        { title: '阅读第一遍' },
        { title: '摘录重点' },
        { title: '输出读书笔记' },
        { title: '复盘行动项' },
      ]},
    ],
  },
  {
    name: '开发一个功能',
    description: '软件开发功能交付流程',
    nodes: [
      { title: '开发一个功能', children: [
        { title: '明确需求' },
        { title: '拆分任务' },
        { title: '编码实现' },
        { title: '自测' },
        { title: '修复问题' },
        { title: '提交代码' },
        { title: '复盘' },
      ]},
    ],
  },
  {
    name: '写一篇文章',
    description: '从选题到发布的写作流程',
    nodes: [
      { title: '写一篇文章', children: [
        { title: '选题' },
        { title: '收集资料' },
        { title: '写大纲' },
        { title: '初稿' },
        { title: '修改' },
        { title: '发布' },
      ]},
    ],
  },
];

interface TemplateState {
  templates: TaskTemplate[];
  loading: boolean;
  loadTemplates: () => Promise<void>;
  createTemplateFromTask: (taskId: string) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  insertTemplate: (
    templateId: string,
    projectId: string,
    parentId?: string | null
  ) => Promise<void>;
  createBuiltInTemplatesIfEmpty: () => Promise<void>;
}

export const useTemplateStore = create<TemplateState>((set, get) => ({
  templates: [],
  loading: false,

  loadTemplates: async () => {
    set({ loading: true });
    const templates = await templateDb.listTemplates();
    set({ templates, loading: false });
  },

  createTemplateFromTask: async (taskId) => {
    await templateDb.createTemplateFromTask(taskId);
    await get().loadTemplates();
  },

  deleteTemplate: async (id) => {
    await templateDb.deleteTemplate(id);
    await get().loadTemplates();
  },

  insertTemplate: async (templateId, projectId, parentId = null) => {
    await templateDb.insertTemplateIntoProject(templateId, projectId, parentId);
  },

  createBuiltInTemplatesIfEmpty: async () => {
    const existing = await templateDb.listTemplates();
    if (existing.length > 0) return;
    for (const t of BUILT_IN_TEMPLATES) {
      await templateDb.createTemplate(t);
    }
    await get().loadTemplates();
  },
}));
