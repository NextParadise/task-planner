import { useEffect, useState } from 'react';
import { ExternalLink, Download } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import type { Resource } from '@/types';
import { isImageFile, isPdfFile, downloadBlob } from '@/utils/fileHelper';

interface ResourcePreviewDialogProps {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResourcePreviewDialog({
  resource,
  open,
  onOpenChange,
}: ResourcePreviewDialogProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  // 管理 blob URL 生命周期
  useEffect(() => {
    if (!resource?.fileBlob) {
      setBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(resource.fileBlob);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [resource?.fileBlob]);

  if (!resource) return null;

  const handleDownload = () => {
    if (resource.fileBlob && resource.fileName) {
      downloadBlob(resource.fileBlob, resource.fileName);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-lg">
      <h3 className="mb-3 pr-6 text-lg font-semibold text-slate-800">
        {resource.title}
      </h3>

      {resource.type === 'file' && resource.fileName && blobUrl && (
        <div>
          {isImageFile(resource.fileName) ? (
            <img
              src={blobUrl}
              alt={resource.title}
              className="max-h-96 w-full rounded-md object-contain"
            />
          ) : isPdfFile(resource.fileName) ? (
            <embed
              src={blobUrl}
              type="application/pdf"
              className="h-96 w-full rounded-md"
            />
          ) : (
            <div className="rounded-md bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-500">
                {resource.fileName}
              </p>
              <Button size="sm" className="mt-3" onClick={handleDownload}>
                <Download size={14} className="mr-1" />
                下载文件
              </Button>
            </div>
          )}
        </div>
      )}

      {resource.type === 'link' && resource.url && (
        <div className="rounded-md bg-slate-50 p-4">
          <p className="mb-3 break-all text-sm text-slate-600">
            {resource.url}
          </p>
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="sm">
              <ExternalLink size={14} className="mr-1" />
              在新标签页打开
            </Button>
          </a>
        </div>
      )}

      {resource.type === 'note' && (
        <div className="max-h-96 overflow-auto rounded-md bg-slate-50 p-4">
          <pre className="whitespace-pre-wrap text-sm text-slate-700">
            {resource.noteContent || '（空内容）'}
          </pre>
        </div>
      )}

      {resource.description && (
        <p className="mt-3 text-sm text-slate-500">{resource.description}</p>
      )}
    </Dialog>
  );
}
