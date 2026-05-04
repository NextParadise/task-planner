import { useState, useRef, useEffect } from 'react';
import { Upload, X, Paperclip, Link2, StickyNote } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { TagInput } from '@/components/ui/TagInput';
import { cn } from '@/utils/cn';
import { readFileAsBlob, formatFileSize, getFileIcon } from '@/utils/fileHelper';
import type { Resource, ResourceType } from '@/types';

interface ResourceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onSubmit: (data: Omit<Resource, 'id' | 'createdAt'>) => Promise<void>;
  initial?: Resource;
}

const tabs: { type: ResourceType; label: string; icon: typeof Paperclip }[] = [
  { type: 'file', label: '文件', icon: Paperclip },
  { type: 'link', label: '链接', icon: Link2 },
  { type: 'note', label: '笔记', icon: StickyNote },
];

export function ResourceFormDialog({
  open,
  onOpenChange,
  projectId,
  onSubmit,
  initial,
}: ResourceFormDialogProps) {
  const isEdit = !!initial;
  const [type, setType] = useState<ResourceType>(initial?.type ?? 'file');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [url, setUrl] = useState(initial?.url ?? '');
  const [noteContent, setNoteContent] = useState(initial?.noteContent ?? '');
  const [fileBlob, setFileBlob] = useState<Blob | undefined>(initial?.fileBlob);
  const [fileName, setFileName] = useState(initial?.fileName ?? '');
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 打开时重置表单：编辑模式填原值，新建模式清空
  useEffect(() => {
    if (open) {
      if (initial) {
        setType(initial.type);
        setTitle(initial.title);
        setDescription(initial.description ?? '');
        setTags([...initial.tags]);
        setUrl(initial.url ?? '');
        setNoteContent(initial.noteContent ?? '');
        setFileBlob(initial.fileBlob);
        setFileName(initial.fileName ?? '');
      } else {
        setType('file');
        setTitle('');
        setDescription('');
        setTags([]);
        setUrl('');
        setNoteContent('');
        setFileBlob(undefined);
        setFileName('');
      }
      setDragging(false);
      setSubmitting(false);
    }
  }, [open, initial?.id]);

  const handleFile = async (file: File) => {
    try {
      const result = await readFileAsBlob(file);
      setFileBlob(result.blob);
      setFileName(result.fileName);
      if (!title) {
        setTitle(result.fileName.replace(/\.[^.]+$/, ''));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '文件读取失败');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleSubmit = async () => {
    if (!title.trim()) return;
    if (type === 'link' && !url.match(/^https?:\/\//)) {
      alert('请输入有效的 URL（以 http:// 或 https:// 开头）');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        projectId,
        type,
        title: title.trim(),
        description: description.trim() || undefined,
        tags,
        fileBlob: type === 'file' ? fileBlob : undefined,
        fileName: type === 'file' ? fileName : undefined,
        url: type === 'link' ? url : undefined,
        noteContent: type === 'note' ? noteContent : undefined,
      });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  const FileIcon = fileName ? getFileIcon(fileName) : Upload;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-md">
      <h3 className="mb-4 text-lg font-semibold text-slate-800">
        {isEdit ? '编辑资源' : '新建资源'}
      </h3>

      {/* Tab 切换 */}
      <div className="mb-4 flex gap-1 rounded-md bg-slate-100 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.type}
            disabled={isEdit && tab.type !== type}
            className={cn(
              'flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors',
              type === tab.type
                ? 'bg-white font-medium text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
              isEdit && tab.type !== type && 'opacity-40'
            )}
            onClick={() => setType(tab.type)}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {/* 文件 Tab */}
        {type === 'file' && (
          <div
            className={cn(
              'rounded-md border-2 border-dashed p-4 text-center transition-colors',
              dragging ? 'border-blue-500 bg-blue-50' : 'border-slate-300',
            )}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            {fileName ? (
              <div className="flex items-center justify-center gap-2">
                <FileIcon size={20} className="text-slate-500" />
                <div className="text-left">
                  <p className="text-sm font-medium text-slate-700">{fileName}</p>
                  {fileBlob && (
                    <p className="text-xs text-slate-400">
                      {formatFileSize(fileBlob.size)}
                    </p>
                  )}
                </div>
                <button
                  className="ml-2 rounded p-1 text-slate-400 hover:text-red-500"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFileBlob(undefined);
                    setFileName('');
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="text-slate-400">
                <Upload size={24} className="mx-auto mb-1" />
                <p className="text-sm">拖拽文件到此或点击选择</p>
                <p className="text-xs">最大 50MB</p>
              </div>
            )}
          </div>
        )}

        {/* 链接 Tab */}
        {type === 'link' && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              URL
            </label>
            <Input
              placeholder="https://"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
        )}

        {/* 笔记 Tab */}
        {type === 'note' && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              内容
            </label>
            <Textarea
              className="min-h-[200px]"
              placeholder="写点什么…"
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
            />
          </div>
        )}

        {/* 通用字段 */}
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            标题
          </label>
          <Input
            placeholder="资源标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            描述（可选）
          </label>
          <Input
            placeholder="简要描述"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            标签
          </label>
          <TagInput value={tags} onChange={setTags} />
        </div>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => onOpenChange(false)}>
          取消
        </Button>
        <Button onClick={handleSubmit} disabled={!title.trim() || submitting}>
          {submitting ? '保存中…' : isEdit ? '保存' : '创建'}
        </Button>
      </div>
    </Dialog>
  );
}
