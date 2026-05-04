import { useState, useEffect, useRef } from 'react';
import { Monitor, CreditCard, ExternalLink, Link2, Ban } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import type { Resource } from '@/types';

type LinkMode = 'iframe' | 'card';

const MODE_KEY = 'link-preview-mode';

function loadMode(): LinkMode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    if (v === 'iframe' || v === 'card') return v;
  } catch { /* ignore */ }
  return 'iframe';
}

interface LinkPreviewProps {
  resource: Resource;
}

export function LinkPreview({ resource }: LinkPreviewProps) {
  const url = resource.url ?? '';
  const [mode, setMode] = useState<LinkMode>(loadMode);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'success' | 'failed'>('loading');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const switchMode = (m: LinkMode) => {
    setMode(m);
    localStorage.setItem(MODE_KEY, m);
  };

  // iframe 加载超时检测
  useEffect(() => {
    if (mode !== 'iframe') return;
    setLoadStatus('loading');
    const timer = setTimeout(() => {
      setLoadStatus((prev) => (prev === 'loading' ? 'failed' : prev));
    }, 5000);
    return () => clearTimeout(timer);
  }, [url, mode]);

  const hostname = (() => {
    try { return new URL(url).hostname; } catch { return url; }
  })();

  const openExternal = () => {
    window.open(url, '_blank', 'noopener');
  };

  return (
    <div className="flex h-full flex-col">
      {/* 工具栏 */}
      <div className="flex items-center gap-1 border-b border-slate-200 px-3 py-2">
        <p className="min-w-0 flex-1 truncate text-xs text-slate-400">
          {url}
        </p>
        <button
          className={cn(
            'rounded p-1.5 text-xs transition-colors',
            mode === 'iframe'
              ? 'bg-blue-100 text-blue-700'
              : 'text-slate-400 hover:bg-slate-100'
          )}
          onClick={() => switchMode('iframe')}
          title="网页预览"
        >
          <Monitor size={14} />
        </button>
        <button
          className={cn(
            'rounded p-1.5 text-xs transition-colors',
            mode === 'card'
              ? 'bg-blue-100 text-blue-700'
              : 'text-slate-400 hover:bg-slate-100'
          )}
          onClick={() => switchMode('card')}
          title="元信息卡片"
        >
          <CreditCard size={14} />
        </button>
        <button
          className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-blue-600"
          onClick={openExternal}
          title="新标签页打开"
        >
          <ExternalLink size={14} />
        </button>
      </div>

      {/* 内容区 */}
      <div className="relative flex-1">
        {mode === 'iframe' ? (
          <>
            <iframe
              ref={iframeRef}
              key={url}
              src={url}
              onLoad={() => setLoadStatus('success')}
              onError={() => setLoadStatus('failed')}
              className="h-full w-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              referrerPolicy="no-referrer"
            />

            {/* 加载中蒙层 */}
            {loadStatus === 'loading' && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                <p className="text-sm text-slate-400">加载中…</p>
              </div>
            )}

            {/* 加载失败覆盖 */}
            {loadStatus === 'failed' && (
              <div className="absolute inset-0 flex items-center justify-center bg-white">
                <div className="text-center">
                  <Ban size={32} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-medium text-slate-600">
                    该网站不支持嵌入预览
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    "{hostname}" 禁止被嵌入
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => switchMode('card')}
                    >
                      <CreditCard size={14} className="mr-1" />
                      查看元信息
                    </Button>
                    <Button size="sm" onClick={openExternal}>
                      <ExternalLink size={14} className="mr-1" />
                      新标签页打开
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          /* card 模式 */
          <div className="flex h-full items-center justify-center p-6">
            <div className="w-full max-w-sm text-center">
              <Link2 size={40} className="mx-auto mb-4 text-slate-300" />
              <h4 className="text-base font-semibold text-slate-800">
                {resource.title}
              </h4>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block break-all text-sm text-blue-500 hover:underline"
              >
                {url}
              </a>
              <p className="mt-1 text-xs text-slate-400">{hostname}</p>
              {resource.description && (
                <p className="mt-3 text-sm text-slate-500">
                  {resource.description}
                </p>
              )}
              {resource.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap justify-center gap-1">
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
              <Button className="mt-5" onClick={openExternal}>
                <ExternalLink size={14} className="mr-1.5" />
                在新标签页打开
              </Button>
              <p className="mt-4 text-xs text-slate-400">
                创建于{' '}
                {new Intl.DateTimeFormat('zh-CN', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                }).format(resource.createdAt)}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
