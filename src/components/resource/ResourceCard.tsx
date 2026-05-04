import { useState } from 'react';
import { FileText, Link2, StickyNote, Pencil, Trash2, LinkIcon } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { Resource } from '@/types';
import { getFileIcon, formatFileSize } from '@/utils/fileHelper';
import { RESOURCE_DRAG_MIME } from '@/utils/resourceDragHelper';

interface ResourceCardProps {
  resource: Resource;
  onPreview: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onLink?: () => void;
}

const typeIcons = { file: FileText, link: Link2, note: StickyNote };

function getSubInfo(r: Resource): string {
  if (r.type === 'file' && r.fileName) {
    const size = r.fileBlob ? formatFileSize(r.fileBlob.size) : '';
    return size ? `${r.fileName} · ${size}` : r.fileName;
  }
  if (r.type === 'link' && r.url) {
    try { return new URL(r.url).hostname; } catch { return r.url; }
  }
  if (r.type === 'note' && r.noteContent) return `${r.noteContent.length} 字`;
  return '';
}

export function ResourceCard({ resource, onPreview, onEdit, onDelete, onLink }: ResourceCardProps) {
  const [isDragging, setIsDragging] = useState(false);
  const Icon = resource.type === 'file' && resource.fileName
    ? getFileIcon(resource.fileName)
    : typeIcons[resource.type];
  const subInfo = getSubInfo(resource);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData(RESOURCE_DRAG_MIME, resource.id);
    e.dataTransfer.setData('text/plain', resource.title);
    e.dataTransfer.effectAllowed = 'copy';
    setIsDragging(true);
  };

  return (
    <div
      className={cn(
        'group cursor-pointer rounded-md border border-slate-200 bg-white p-3 transition-shadow hover:shadow-sm',
        isDragging && 'opacity-50'
      )}
      onClick={onPreview}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={() => setIsDragging(false)}
    >
      <div className="flex items-start gap-2">
        <Icon size={16} className="mt-0.5 shrink-0 text-slate-400" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-700">{resource.title}</p>
          {subInfo && <p className="mt-0.5 truncate text-xs text-slate-400">{subInfo}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          {onLink && (
            <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-500" title="关联到选中任务" onClick={(e) => { e.stopPropagation(); onLink(); }}>
              <LinkIcon size={12} />
            </button>
          )}
          <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" title="编辑" onClick={(e) => { e.stopPropagation(); onEdit(); }}>
            <Pencil size={12} />
          </button>
          <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500" title="删除" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
            <Trash2 size={12} />
          </button>
        </div>
      </div>
      {resource.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {resource.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}
