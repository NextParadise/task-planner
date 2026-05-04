import { FileText, Link2, StickyNote, Unlink } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { MindMapResourceLayout } from '@/utils/mindMapLayout';

interface MindMapResourceCardProps {
  layout: MindMapResourceLayout;
  onPreview: (resourceId: string) => void;
  onUnlink: (taskId: string, resourceId: string) => void;
}

const typeIcons = { file: FileText, link: Link2, note: StickyNote };

export function MindMapResourceCard({ layout, onPreview, onUnlink }: MindMapResourceCardProps) {
  const Icon = typeIcons[layout.resource.type] ?? FileText;

  return (
    <div
      className={cn(
        'absolute flex cursor-pointer items-center gap-1.5 rounded border border-dashed border-amber-300 bg-amber-50 px-2 py-1.5 text-xs transition-shadow hover:shadow-sm'
      )}
      style={{
        transform: `translate(${layout.x}px, ${layout.y}px)`,
        width: layout.width,
        height: layout.height,
      }}
      onClick={(e) => { e.stopPropagation(); onPreview(layout.resourceId); }}
    >
      <Icon size={12} className="shrink-0 text-amber-500" />
      <span className="min-w-0 flex-1 truncate text-slate-600">
        {layout.resource.title}
      </span>
      <button
        className="shrink-0 rounded p-0.5 text-amber-400 hover:text-red-500"
        title="取消关联"
        onClick={(e) => {
          e.stopPropagation();
          onUnlink(layout.taskId, layout.resourceId);
        }}
      >
        <Unlink size={10} />
      </button>
    </div>
  );
}
