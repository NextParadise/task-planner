import {
  FileText,
  Image,
  FileSpreadsheet,
  Presentation,
  FileArchive,
  File,
  FileCode,
} from 'lucide-react';
import type { FC } from 'react';
import type { LucideProps } from 'lucide-react';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

export async function readFileAsBlob(
  file: File
): Promise<{ blob: Blob; fileName: string }> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`文件大小超出限制（最大 50MB），当前 ${formatFileSize(file.size)}`);
  }
  const buffer = await file.arrayBuffer();
  return {
    blob: new Blob([buffer], { type: file.type }),
    fileName: file.name,
  };
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const iconMap: Record<string, FC<LucideProps>> = {
  pdf: FileText,
  doc: FileText,
  docx: FileText,
  xls: FileSpreadsheet,
  xlsx: FileSpreadsheet,
  ppt: Presentation,
  pptx: Presentation,
  png: Image,
  jpg: Image,
  jpeg: Image,
  gif: Image,
  webp: Image,
  svg: Image,
  zip: FileArchive,
  rar: FileArchive,
  '7z': FileArchive,
  md: FileCode,
  txt: FileText,
};

export function getFileIcon(fileName: string): FC<LucideProps> {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return iconMap[ext] ?? File;
}

const imageExts = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg']);

export function isImageFile(fileName: string): boolean {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return imageExts.has(ext);
}

export function isPdfFile(fileName: string): boolean {
  return fileName.toLowerCase().endsWith('.pdf');
}

export function isDocxFile(fileName: string): boolean {
  return fileName.toLowerCase().endsWith('.docx');
}

const textExts = new Set(['md', 'txt', 'json', 'csv', 'log', 'yml', 'yaml']);

export function isTextFile(fileName: string): boolean {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return textExts.has(ext);
}

export function isCsvFile(fileName: string): boolean {
  return fileName.toLowerCase().endsWith('.csv');
}

function getExt(fileName: string): string {
  return fileName.split('.').pop()?.toLowerCase() ?? '';
}

/** 判断文件是否可在线预览 */
export function canPreview(fileName: string): boolean {
  const ext = getExt(fileName);
  return imageExts.has(ext) || ext === 'pdf' || ext === 'docx' || textExts.has(ext);
}
