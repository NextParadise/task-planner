# 项目宪法 - Task Planner

> 你是这个项目的核心开发者。每次开始新任务前必须先读这份文档。

## 项目简介
Web 任务规划工具：将大任务拆解为小步骤，附带前置资源管理、时间排期、思维导图可视化。
数据全部本地存储（IndexedDB），无后端。运行环境为 Windows 11 + PowerShell。

## 技术栈（已锁定，不要替换）
- Vite + React 18 + TypeScript（严格模式）
- Tailwind CSS v3
- Zustand（状态管理）
- Dexie.js（IndexedDB 封装）
- React Router v6
- lucide-react（图标）
- markmap-lib + markmap-view（思维导图）
- frappe-gantt（甘特图）
- @dnd-kit（拖拽）
- nanoid（ID 生成）

## Windows 注意事项
- 代码里路径分隔符始终用 /
- npm script 不要用 && 链命令
- git 配 core.autocrlf=input

## 浏览器通知限制
- 浏览器通知仅保证页面打开或浏览器后台运行期间触发，不保证浏览器完全关闭后触发。
- Windows 请勿打扰可能拦截系统通知，因此提供页面内提醒兜底。

## 目录结构（严格遵守）
```
src/
├── components/
│   ├── ui/         通用 UI 组件（轻量自研）
│   ├── layout/     布局
│   ├── task/       任务相关
│   ├── resource/   资源相关
│   └── mindmap/    思维导图
├── pages/          路由页面
├── store/          Zustand stores
├── db/             Dexie 数据访问层（唯一数据出入口）
├── types/          TS 类型
├── utils/          纯工具函数
└── hooks/          自定义 hooks
```

## 数据模型（src/types/index.ts）
```typescript
export type TaskStatus = 'todo' | 'doing' | 'done' | 'paused';
export type ResourceType = 'file' | 'link' | 'note';

export interface Project {
  id: string;
  name: string;
  description?: string;
  rootTaskId: string;
  createdAt: number;
  updatedAt: number;
}

export interface TaskNode {
  id: string;
  projectId: string;
  parentId: string | null;
  title: string;
  description?: string;
  order: number;
  status: TaskStatus;
  linkedResourceIds: string[];
  schedule?: {
    startAt?: number;
    endAt?: number;
    estimatedMinutes?: number;
    reminderAt?: number;
  };
  createdAt: number;
  updatedAt: number;
}

export interface Resource {
  id: string;
  projectId: string;
  type: ResourceType;
  title: string;
  description?: string;
  tags: string[];
  fileBlob?: Blob;
  fileName?: string;
  url?: string;
  noteContent?: string;
  createdAt: number;
}
```

## Dexie Schema（src/db/schema.ts）
```typescript
this.version(1).stores({
  projects: 'id, name, createdAt',
  tasks: 'id, projectId, parentId, status, [projectId+parentId]',
  resources: 'id, projectId, type, *tags',
});
```

## 编码规范
1. 所有数据库操作必须封装在 src/db/ 下，组件不直接 import dexie
2. 单文件 ≤ 200 行，超出立即拆分
3. 函数式组件 + hooks，禁用 class
4. 异步用 async/await，不用 .then 链
5. ID 用 nanoid() 生成
6. 时间戳统一用 number（Date.now()）
7. 中文注释关键逻辑，英文命名变量
8. 禁用 any，必要时用 unknown

## 协作流程
- 大改动前列出"将修改的文件清单"等用户确认
- 写完一个切片后跑 npm run build 验证类型
- 每切片完成：git add . && git commit -m "feat: 切片N - 描述"

## 禁止事项
- 不写 TODO 占位
- 不引入新 npm 依赖前必须问
- 不重构未要求的代码
- 不在 npm script 用 && 链命令

## 切片进度
- [x] 切片 0：环境与初始化
- [x] 切片 1：项目 CRUD + 首页
- [x] 切片 2：任务树 CRUD + 渲染
- [x] 切片 3：节点详情 + 状态切换
- [x] 切片 4：资源管理 + 关联
  - [x] 切片 4.5：资源管理体验升级（表单重置/拖拽上传/docx预览/抽屉式预览）
  - [x] 切片 4.6：三栏宽度可调节
  - [x] 切片 4.7：链接iframe预览与抽屉宽度可调
- [x] 切片 5：时间提醒 + 番茄钟/倒计时
  - [x] 切片 5.1：时间体验优化与番茄钟倒计时
- [x] 切片 6：思维导图视图（自定义 HTML 节点 + SVG 连线 + 树布局算法，未引入大型图库）
- [x] 切片 7：拖拽排序 + 任务模板 + PWA 离线增强（dnd-kit 拖拽，模板存 IndexedDB，manifest + SW 离线缓存）
  - [x] 切片 7.1：拖拽落点可视化增强（top/body/bottom/root 实时高亮 + 非法落点红色提示）
- [x] 切片 8：可编辑思维导图 + 资源可视化关联 + 拖拽关联
  - [x] 切片 8.1：思维导图交互修复（滚轮围绕光标缩放、任务节点拖拽、菜单hover稳定）
  - [x] 切片 8.2：拖拽虚化子树 + 修复导图drop碰撞检测 + 修复资源重复拖拽
- [x] 切片 13：Electron 桌面端封装（electron + electron-builder，dev 加载 Vite，prod 加载 dist，Electron 跳过 SW，外部链接系统浏览器打开）
