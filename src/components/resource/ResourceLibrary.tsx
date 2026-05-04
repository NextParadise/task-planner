import { useState, useRef } from 'react';
import { Plus, Search, FolderOpen, Upload } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useResourceStore } from '@/store/resourceStore';
import { useTaskStore } from '@/store/taskStore';
import { RESOURCE_DRAG_MIME } from '@/utils/resourceDragHelper';
import { Select } from '@/components/ui/Select';
import { ResourceCard } from './ResourceCard';
import { ResourceFormDialog } from './ResourceFormDialog';
import { ResourcePreviewDialog } from './ResourcePreviewDialog';
import { readFileAsBlob } from '@/utils/fileHelper';
import type { Resource } from '@/types';

const typeOptions = [
  { value: 'all', label: '全部' },
  { value: 'file', label: '文件' },
  { value: 'link', label: '链接' },
  { value: 'note', label: '笔记' },
];

interface ResourceLibraryProps {
  projectId: string;
}

export function ResourceLibrary({ projectId }: ResourceLibraryProps) {
  const {
    keyword,
    typeFilter,
    setKeyword,
    setTypeFilter,
    addResource,
    updateResource,
    deleteResource,
    getFilteredResources,
  } = useResourceStore();
  const { selectedTaskId, linkResource } = useTaskStore();

  const filtered = getFilteredResources();

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Resource | undefined>();
  const [previewTarget, setPreviewTarget] = useState<Resource | null>(null);
  const [dragging, setDragging] = useState(false);
  // 计数器解决子元素 dragenter/dragleave 冲突
  const dragCounter = useRef(0);

  const handleCreate = async (data: Omit<Resource, 'id' | 'createdAt'>) => {
    await addResource(data);
  };

  const handleEdit = async (
    id: string,
    data: Omit<Resource, 'id' | 'createdAt'>
  ) => {
    const { projectId: _p, ...patch } = data;
    await updateResource(id, patch);
  };

  const handleLink = (resourceId: string) => {
    if (selectedTaskId) {
      linkResource(selectedTaskId, resourceId);
    }
  };

  // 只拦截外部文件拖入，不拦截内部资源卡片拖出
  const isExternalFileDrag = (e: React.DragEvent) =>
    e.dataTransfer.types.includes('Files') &&
    !Array.from(e.dataTransfer.types).includes(RESOURCE_DRAG_MIME);

  const handleDragEnter = (e: React.DragEvent) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    dragCounter.current++;
    setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) setDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    dragCounter.current = 0;
    setDragging(false);

    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      try {
        const result = await readFileAsBlob(file);
        await addResource({
          projectId,
          type: 'file',
          title: result.fileName.replace(/\.[^.]+$/, ''),
          tags: [],
          fileBlob: result.blob,
          fileName: result.fileName,
        });
      } catch (err) {
        alert(err instanceof Error ? err.message : `文件 ${file.name} 上传失败`);
      }
    }
  };

  return (
    <div
      className="relative flex h-full flex-col"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* 拖拽蒙层 */}
      {dragging && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-md border-2 border-dashed border-blue-500 bg-blue-50/80">
          <div className="text-center text-blue-600">
            <Upload size={28} className="mx-auto mb-1" />
            <p className="text-sm font-medium">释放即可上传</p>
          </div>
        </div>
      )}

      {/* 工具栏 */}
      <div className="border-b border-slate-200 p-2">
        <div className="mb-2 flex items-center gap-1">
          <span className="flex-1 text-xs font-medium text-slate-500">
            资源库
          </span>
          <button
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600"
            title="新建资源"
            onClick={() => { setEditTarget(undefined); setFormOpen(true); }}
          >
            <Plus size={14} />
          </button>
        </div>
        <div className={cn('relative mb-2')}>
          <Search
            size={14}
            className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-7 pr-2 text-xs placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/20"
            placeholder="搜索资源…"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
        <Select
          value={typeFilter}
          onChange={(v) => setTypeFilter(v as typeof typeFilter)}
          options={typeOptions}
          className="text-xs"
        />
      </div>

      {/* 列表 */}
      <div className="flex-1 overflow-auto p-2">
        {filtered.length === 0 ? (
          <div className="mt-8 text-center text-slate-400">
            <FolderOpen size={32} className="mx-auto mb-2" />
            <p className="text-xs">暂无资源，点击新建或拖入文件</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((r) => (
              <ResourceCard
                key={r.id}
                resource={r}
                onPreview={() => setPreviewTarget(r)}
                onEdit={() => { setEditTarget(r); setFormOpen(true); }}
                onDelete={() => deleteResource(r.id)}
                onLink={selectedTaskId ? () => handleLink(r.id) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* 新建/编辑弹窗 */}
      <ResourceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projectId={projectId}
        initial={editTarget}
        onSubmit={async (data) => {
          if (editTarget) {
            await handleEdit(editTarget.id, data);
          } else {
            await handleCreate(data);
          }
        }}
      />

      {/* 预览抽屉 */}
      <ResourcePreviewDialog
        resource={previewTarget}
        open={previewTarget !== null}
        onOpenChange={(open) => { if (!open) setPreviewTarget(null); }}
      />
    </div>
  );
}
