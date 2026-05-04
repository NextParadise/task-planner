import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronsUpDown,
  ChevronsDownUp,
  Home,
  Crosshair,
} from 'lucide-react';

interface MindMapToolbarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitView: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onResetPan: () => void;
  onLocateSelected?: () => void;
  hasSelection?: boolean;
}

function ToolBtn({
  onClick,
  title,
  disabled,
  children,
}: {
  onClick: () => void;
  title: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
      onClick={onClick}
      title={title}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function MindMapToolbar({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitView,
  onExpandAll,
  onCollapseAll,
  onResetPan,
  onLocateSelected,
  hasSelection,
}: MindMapToolbarProps) {
  return (
    <div className="absolute left-3 top-3 z-10 flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white/90 px-1 py-0.5 shadow-sm backdrop-blur">
      <ToolBtn onClick={onZoomIn} title="放大">
        <ZoomIn size={14} />
      </ToolBtn>
      <span
        className="min-w-[40px] cursor-pointer text-center text-xs text-slate-500"
        onClick={onResetZoom}
        title="重置为 100%"
      >
        {Math.round(zoom * 100)}%
      </span>
      <ToolBtn onClick={onZoomOut} title="缩小">
        <ZoomOut size={14} />
      </ToolBtn>

      <div className="mx-0.5 h-4 w-px bg-slate-200" />

      <ToolBtn onClick={onFitView} title="适应视图">
        <Maximize2 size={14} />
      </ToolBtn>
      <ToolBtn onClick={onResetPan} title="回到原点">
        <Home size={14} />
      </ToolBtn>

      <div className="mx-0.5 h-4 w-px bg-slate-200" />

      <ToolBtn onClick={onExpandAll} title="展开全部">
        <ChevronsUpDown size={14} />
      </ToolBtn>
      <ToolBtn onClick={onCollapseAll} title="折叠全部">
        <ChevronsDownUp size={14} />
      </ToolBtn>

      {onLocateSelected && (
        <>
          <div className="mx-0.5 h-4 w-px bg-slate-200" />
          <ToolBtn
            onClick={onLocateSelected}
            title="定位选中任务"
            disabled={!hasSelection}
          >
            <Crosshair size={14} />
          </ToolBtn>
        </>
      )}
    </div>
  );
}
