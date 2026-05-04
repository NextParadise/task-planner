import { useState, useEffect } from 'react';
import { FileText, Link2, StickyNote, X } from 'lucide-react';
import { useTaskStore } from '@/store/taskStore';
import { Button } from '@/components/ui/Button';
import { LinkResourceDialog } from './LinkResourceDialog';
import { ResourcePreviewDialog } from '@/components/resource/ResourcePreviewDialog';
import * as resourceDb from '@/db/resourceDb';
import type { Resource } from '@/types';

const typeIcons = { file: FileText, link: Link2, note: StickyNote };

interface LinkedResourcesSectionProps {
  taskId: string;
  linkedIds: string[];
  projectId: string;
}

export function LinkedResourcesSection({
  taskId,
  linkedIds,
  projectId,
}: LinkedResourcesSectionProps) {
  const { unlinkResource } = useTaskStore();
  const [resources, setResources] = useState<Resource[]>([]);
  const [linkOpen, setLinkOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<Resource | null>(null);

  useEffect(() => {
    resourceDb.listResourcesByIds(linkedIds).then(setResources);
  }, [linkedIds]);

  return (
    <section className="mt-4 border-t border-slate-200 pt-4">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-xs font-medium uppercase tracking-wide text-slate-500">
          关联资源 {resources.length > 0 && `(${resources.length})`}
        </h4>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLinkOpen(true)}
          className="text-xs"
        >
          + 关联
        </Button>
      </div>

      {resources.length === 0 ? (
        <p className="text-sm text-slate-400">暂无关联资源</p>
      ) : (
        <div className="space-y-1">
          {resources.map((r) => {
            const Icon = typeIcons[r.type];
            return (
              <div
                key={r.id}
                className="group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-slate-100"
                onClick={() => setPreviewTarget(r)}
              >
                <Icon size={14} className="shrink-0 text-slate-400" />
                <span className="min-w-0 flex-1 truncate text-slate-700">
                  {r.title}
                </span>
                <button
                  className="shrink-0 rounded p-0.5 text-slate-400 opacity-0 hover:text-red-500 group-hover:opacity-100"
                  title="移除关联"
                  onClick={(e) => {
                    e.stopPropagation();
                    unlinkResource(taskId, r.id);
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <LinkResourceDialog
        open={linkOpen}
        onOpenChange={setLinkOpen}
        taskId={taskId}
        projectId={projectId}
      />

      <ResourcePreviewDialog
        resource={previewTarget}
        open={previewTarget !== null}
        onOpenChange={(open) => { if (!open) setPreviewTarget(null); }}
      />
    </section>
  );
}
