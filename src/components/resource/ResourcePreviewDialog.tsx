import { useEffect, useState } from 'react';
import { ExternalLink, Download } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';
import type { Resource } from '@/types';
import {
  isImageFile,
  isPdfFile,
  isDocxFile,
  isTextFile,
  isCsvFile,
  downloadBlob,
  formatFileSize,
  getFileIcon,
} from '@/utils/fileHelper';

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
  const [textContent, setTextContent] = useState<string | null>(null);
  const [docxHtml, setDocxHtml] = useState<string | null>(null);
  const [docxError, setDocxError] = useState(false);

  useEffect(() => {
    if (!resource?.fileBlob) {
      setBlobUrl(null);
      setTextContent(null);
      setDocxHtml(null);
      setDocxError(false);
      return;
    }

    const blob = resource.fileBlob;
    const fileName = resource.fileName ?? '';

    // blob URL 用于图片和 PDF
    if (isImageFile(fileName) || isPdfFile(fileName)) {
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    }

    // docx 预览（动态加载 mammoth）
    if (isDocxFile(fileName)) {
      setDocxHtml(null);
      setDocxError(false);
      (async () => {
        try {
          const mammoth = await import('mammoth');
          const arrayBuffer = await blob.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer });
          setDocxHtml(result.value);
        } catch {
          setDocxError(true);
        }
      })();
      return;
    }

    // 纯文本类预览
    if (isTextFile(fileName)) {
      blob.text().then(setTextContent);
      return;
    }
  }, [resource?.fileBlob, resource?.fileName]);

  if (!resource) return null;

  const fileName = resource.fileName ?? '';

  const handleDownload = () => {
    if (resource.fileBlob && resource.fileName) {
      downloadBlob(resource.fileBlob, resource.fileName);
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={resource.title}>
      <div className="p-4">
        {/* 文件类型预览 */}
        {resource.type === 'file' && fileName && (
          <div>
            {/* 图片预览 */}
            {isImageFile(fileName) && blobUrl && (
              <img
                src={blobUrl}
                alt={resource.title}
                className="max-h-96 w-full rounded-md object-contain"
              />
            )}

            {/* PDF 预览 */}
            {isPdfFile(fileName) && blobUrl && (
              <embed
                src={blobUrl}
                type="application/pdf"
                className="h-[500px] w-full rounded-md"
              />
            )}

            {/* docx 预览 */}
            {isDocxFile(fileName) && (
              <div>
                {docxHtml ? (
                  <div
                    className="prose-sm max-h-[500px] overflow-auto rounded-md border border-slate-200 bg-white p-4 text-sm"
                    dangerouslySetInnerHTML={{ __html: docxHtml }}
                  />
                ) : docxError ? (
                  <FallbackCard
                    fileName={fileName}
                    fileSize={resource.fileBlob?.size}
                    onDownload={handleDownload}
                    message="无法预览此文件"
                  />
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">
                    正在加载预览…
                  </p>
                )}
              </div>
            )}

            {/* 文本类预览 */}
            {isTextFile(fileName) && textContent !== null && (
              <div>
                {isCsvFile(fileName) ? (
                  <CsvTable content={textContent} />
                ) : (
                  <pre className="max-h-[500px] overflow-auto rounded-md border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                    {textContent}
                  </pre>
                )}
              </div>
            )}

            {/* 不支持预览的文件 */}
            {!isImageFile(fileName) &&
              !isPdfFile(fileName) &&
              !isDocxFile(fileName) &&
              !isTextFile(fileName) && (
                <FallbackCard
                  fileName={fileName}
                  fileSize={resource.fileBlob?.size}
                  onDownload={handleDownload}
                  message="该格式暂不支持在线预览"
                />
              )}

            {/* 下载按钮（可预览的文件也提供下载） */}
            {(isImageFile(fileName) ||
              isPdfFile(fileName) ||
              isDocxFile(fileName) ||
              isTextFile(fileName)) && (
              <div className="mt-3">
                <Button variant="secondary" size="sm" onClick={handleDownload}>
                  <Download size={14} className="mr-1" />
                  下载
                </Button>
              </div>
            )}
          </div>
        )}

        {/* 链接类型 */}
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

        {/* 笔记类型 */}
        {resource.type === 'note' && (
          <div className="max-h-[500px] overflow-auto rounded-md bg-slate-50 p-4">
            <pre className="whitespace-pre-wrap text-sm text-slate-700">
              {resource.noteContent || '（空内容）'}
            </pre>
          </div>
        )}

        {/* 描述 */}
        {resource.description && (
          <p className="mt-4 text-sm text-slate-500">{resource.description}</p>
        )}

        {/* 标签 */}
        {resource.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {resource.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Drawer>
  );
}

/** 不可预览文件的信息卡 */
function FallbackCard({
  fileName,
  fileSize,
  onDownload,
  message,
}: {
  fileName: string;
  fileSize?: number;
  onDownload: () => void;
  message: string;
}) {
  const Icon = getFileIcon(fileName);
  return (
    <div className="rounded-md bg-slate-50 p-6 text-center">
      <Icon size={32} className="mx-auto mb-2 text-slate-400" />
      <p className="text-sm font-medium text-slate-700">{fileName}</p>
      {fileSize !== undefined && (
        <p className="mt-0.5 text-xs text-slate-400">
          {formatFileSize(fileSize)}
        </p>
      )}
      <p className="mt-2 text-xs text-slate-400">{message}</p>
      <Button size="sm" className="mt-3" onClick={onDownload}>
        <Download size={14} className="mr-1" />
        下载查看
      </Button>
    </div>
  );
}

/** CSV 简易表格渲染 */
function CsvTable({ content }: { content: string }) {
  const rows = content
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => line.split(','));

  return (
    <div className="max-h-[500px] overflow-auto rounded-md border border-slate-200">
      <table className="w-full text-left text-xs">
        {rows.length > 0 && (
          <thead className="sticky top-0 bg-slate-100">
            <tr>
              {rows[0].map((cell, i) => (
                <th
                  key={i}
                  className="border-b border-slate-200 px-3 py-1.5 font-medium text-slate-600"
                >
                  {cell.trim()}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.slice(1).map((row, ri) => (
            <tr key={ri} className="border-b border-slate-100">
              {row.map((cell, ci) => (
                <td key={ci} className="px-3 py-1 text-slate-700">
                  {cell.trim()}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
