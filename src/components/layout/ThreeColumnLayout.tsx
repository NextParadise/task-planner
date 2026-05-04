import type { ReactNode } from 'react';

interface ThreeColumnLayoutProps {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
}

export function ThreeColumnLayout({
  left,
  center,
  right,
}: ThreeColumnLayoutProps) {
  return (
    <div className="flex h-screen">
      {/* 左栏 */}
      <div className="w-64 shrink-0 overflow-auto border-r border-slate-200 bg-white">
        {left}
      </div>
      {/* 中间 */}
      <div className="flex-1 overflow-auto">{center}</div>
      {/* 右栏 */}
      <div className="w-80 shrink-0 overflow-auto border-l border-slate-200 bg-white">
        {right}
      </div>
    </div>
  );
}
