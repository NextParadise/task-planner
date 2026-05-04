import { useState, useEffect } from 'react';
import { Search, Check } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { useTaskStore } from '@/store/taskStore';
import * as resourceDb from '@/db/resourceDb';
import type { Resource } from '@/types';

interface LinkResourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  projectId: string;
}

export function LinkResourceDialog({
  open,
  onOpenChange,
  taskId,
  projectId,
}: LinkResourceDialogProps) {
  const { flat, linkResource, unlinkResource } = useTaskStore();
  const [resources, setResources] = useState<Resource[]>([]);
  const [keyword, setKeyword] = useState('');

  const task = flat.find((t) => t.id === taskId);
  const linkedIds = new Set(task?.linkedResourceIds ?? []);

  useEffect(() => {
    if (open) {
      resourceDb.listResourcesByProject(projectId).then(setResources);
      setKeyword('');
    }
  }, [open, projectId]);

  const filtered = keyword
    ? resources.filter((r) =>
        r.title.toLowerCase().includes(keyword.toLowerCase())
      )
    : resources;

  const toggle = (resourceId: string) => {
    if (linkedIds.has(resourceId)) {
      unlinkResource(taskId, resourceId);
    } else {
      linkResource(taskId, resourceId);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <h3 className="mb-3 text-lg font-semibold text-slate-800">
        关联资源
      </h3>

      <div className="relative mb-3">
        <Search
          size={14}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          className="w-full rounded-md border border-slate-300 bg-white py-2 pl-8 pr-3 text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          placeholder="搜索资源…"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          autoFocus
        />
      </div>

      <div className="max-h-64 overflow-auto">
        {filtered.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-400">
            暂无资源
          </p>
        ) : (
          <div className="space-y-0.5">
            {filtered.map((r) => (
              <button
                key={r.id}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-slate-100"
                onClick={() => toggle(r.id)}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    linkedIds.has(r.id)
                      ? 'border-blue-500 bg-blue-500 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {linkedIds.has(r.id) && <Check size={10} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-slate-700">
                  {r.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-end">
        <Button onClick={() => onOpenChange(false)}>完成</Button>
      </div>
    </Dialog>
  );
}
