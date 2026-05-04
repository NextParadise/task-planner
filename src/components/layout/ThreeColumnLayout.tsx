import { useState, useRef, useCallback, useEffect, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

const STORAGE_KEY = 'task-planner-layout';
const LEFT_DEFAULT = 256;
const LEFT_MIN = 200;
const LEFT_MAX = 480;
const RIGHT_DEFAULT = 320;
const RIGHT_MIN = 280;
const RIGHT_MAX = 600;

function loadSaved(): { leftWidth: number; rightWidth: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        leftWidth: clamp(parsed.leftWidth ?? LEFT_DEFAULT, LEFT_MIN, LEFT_MAX),
        rightWidth: clamp(parsed.rightWidth ?? RIGHT_DEFAULT, RIGHT_MIN, RIGHT_MAX),
      };
    }
  } catch { /* ignore */ }
  return { leftWidth: LEFT_DEFAULT, rightWidth: RIGHT_DEFAULT };
}

function saveSizes(leftWidth: number, rightWidth: number) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ leftWidth, rightWidth }));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

interface ThreeColumnLayoutProps {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
}

export function ThreeColumnLayout({ left, center, right }: ThreeColumnLayoutProps) {
  const [leftWidth, setLeftWidth] = useState(() => loadSaved().leftWidth);
  const [rightWidth, setRightWidth] = useState(() => loadSaved().rightWidth);

  // 记录拖拽起始状态
  const dragRef = useRef<{
    side: 'left' | 'right';
    startX: number;
    startWidth: number;
  } | null>(null);

  const onMouseMove = useCallback((e: MouseEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const delta = e.clientX - drag.startX;

    if (drag.side === 'left') {
      setLeftWidth(clamp(drag.startWidth + delta, LEFT_MIN, LEFT_MAX));
    } else {
      // 右栏：鼠标向左 = 宽度增大
      setRightWidth(clamp(drag.startWidth - delta, RIGHT_MIN, RIGHT_MAX));
    }
  }, []);

  const onMouseUp = useCallback(() => {
    dragRef.current = null;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    // 拖拽结束时持久化
    setLeftWidth((lw) => {
      setRightWidth((rw) => {
        saveSizes(lw, rw);
        return rw;
      });
      return lw;
    });
  }, [onMouseMove]);

  const startDrag = useCallback(
    (side: 'left' | 'right', e: React.MouseEvent) => {
      e.preventDefault();
      dragRef.current = {
        side,
        startX: e.clientX,
        startWidth: side === 'left' ? leftWidth : rightWidth,
      };
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    },
    [leftWidth, rightWidth, onMouseMove, onMouseUp]
  );

  // 清理：组件卸载时移除事件
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [onMouseMove, onMouseUp]);

  const resetLeft = () => {
    setLeftWidth(LEFT_DEFAULT);
    saveSizes(LEFT_DEFAULT, rightWidth);
  };

  const resetRight = () => {
    setRightWidth(RIGHT_DEFAULT);
    saveSizes(leftWidth, RIGHT_DEFAULT);
  };

  return (
    <div className="flex h-full">
      {/* 左栏 */}
      <div
        className="shrink-0 overflow-auto bg-white"
        style={{ width: leftWidth }}
      >
        {left}
      </div>

      {/* 左侧分割条 */}
      <div
        className={cn(
          'w-1 shrink-0 cursor-col-resize bg-slate-200 transition-colors hover:bg-blue-400'
        )}
        onMouseDown={(e) => startDrag('left', e)}
        onDoubleClick={resetLeft}
      />

      {/* 中间 */}
      <div className="min-w-0 flex-1 overflow-auto">{center}</div>

      {/* 右侧分割条 */}
      <div
        className={cn(
          'w-1 shrink-0 cursor-col-resize bg-slate-200 transition-colors hover:bg-blue-400'
        )}
        onMouseDown={(e) => startDrag('right', e)}
        onDoubleClick={resetRight}
      />

      {/* 右栏 */}
      <div
        className="shrink-0 overflow-auto bg-white"
        style={{ width: rightWidth }}
      >
        {right}
      </div>
    </div>
  );
}
