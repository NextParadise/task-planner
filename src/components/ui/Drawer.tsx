import {
  useEffect,
  useCallback,
  useState,
  useRef,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

const STORAGE_KEY = 'preview-drawer-width';
const DEFAULT_WIDTH = 480;
const MIN_WIDTH = 320;

function loadWidth(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return clamp(Number(raw));
  } catch { /* ignore */ }
  return DEFAULT_WIDTH;
}

function clamp(v: number) {
  const maxW = Math.round(window.innerWidth * 0.8);
  return Math.min(maxW, Math.max(MIN_WIDTH, v));
}

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  className?: string;
  title?: string;
}

export function Drawer({
  open,
  onOpenChange,
  children,
  className,
  title,
}: DrawerProps) {
  const [width, setWidth] = useState(loadWidth);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    },
    [onOpenChange]
  );

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [open, handleKeyDown]);

  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!dragRef.current) return;
    // 抽屉在右侧：宽度 = 视口宽 - 鼠标 X
    const newWidth = clamp(window.innerWidth - e.clientX);
    setWidth(newWidth);
  }, []);

  const onMouseUp = useCallback(() => {
    dragRef.current = null;
    setDragging(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    setWidth((w) => {
      localStorage.setItem(STORAGE_KEY, String(w));
      return w;
    });
  }, [onMouseMove]);

  const startDrag = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      dragRef.current = { startX: e.clientX, startWidth: width };
      setDragging(true);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    },
    [width, onMouseMove, onMouseUp]
  );

  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [onMouseMove, onMouseUp]);

  const resetWidth = () => {
    setWidth(DEFAULT_WIDTH);
    localStorage.setItem(STORAGE_KEY, String(DEFAULT_WIDTH));
  };

  return (
    <div
      className={cn(
        'fixed right-0 top-0 z-40 flex h-screen flex-col border-l border-slate-200 bg-white shadow-xl transition-transform duration-300',
        open ? 'translate-x-0' : 'translate-x-full',
        className
      )}
      style={{ width }}
    >
      {/* 左侧拖拽分割条 */}
      <div
        className="absolute -left-1 top-0 z-10 h-full w-1 cursor-col-resize bg-slate-200 transition-colors hover:bg-blue-400"
        onMouseDown={startDrag}
        onDoubleClick={resetWidth}
      />

      {/* 拖拽时在内容区覆盖透明层，防止 iframe 捕获鼠标 */}
      {dragging && <div className="absolute inset-0 z-20" />}

      {/* Header */}
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <h3 className="flex-1 truncate text-sm font-semibold text-slate-800">
          {title}
        </h3>
        <button
          onClick={() => onOpenChange(false)}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">{children}</div>
    </div>
  );
}
