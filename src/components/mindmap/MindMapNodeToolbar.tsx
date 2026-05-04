import { Pencil, Plus, CornerDownRight, Trash2, ChevronRight, RotateCw, StickyNote } from 'lucide-react';
import type { TaskStatus } from '@/types';

interface MindMapNodeToolbarProps {
  onEdit: () => void;
  onAddChild: () => void;
  onAddSibling: () => void;
  onAddNote: () => void;
  onDelete: () => void;
  onCycleStatus: () => void;
  onToggleCollapse?: () => void;
  isCollapsed?: boolean;
  isRoot: boolean;
  status: TaskStatus;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const nextStatus: Record<string, TaskStatus> = {
  todo: 'doing',
  doing: 'done',
  done: 'todo',
  paused: 'todo',
};

const statusLabel: Record<string, string> = {
  todo: '开始',
  doing: '完成',
  done: '重做',
  paused: '继续',
};

export function MindMapNodeToolbar({
  onEdit, onAddChild, onAddSibling, onAddNote, onDelete,
  onCycleStatus, onToggleCollapse, isCollapsed, isRoot, status,
  onMouseEnter, onMouseLeave,
}: MindMapNodeToolbarProps) {
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      data-node-menu
      className="absolute -top-9 right-0 z-50 flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-1 py-0.5 shadow-sm"
      onClick={stop}
      onMouseDown={stop}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <Btn title="编辑标题" onClick={onEdit}><Pencil size={11} /></Btn>
      <Btn title="添加子任务" onClick={onAddChild}><Plus size={11} /></Btn>
      <Btn title="添加同级任务" onClick={onAddSibling}><CornerDownRight size={11} /></Btn>
      <Btn title="添加笔记" onClick={onAddNote}><StickyNote size={11} /></Btn>
      <Btn title={statusLabel[status]} onClick={onCycleStatus}><RotateCw size={11} /></Btn>
      {onToggleCollapse && (
        <Btn title={isCollapsed ? '展开' : '折叠'} onClick={onToggleCollapse}>
          <ChevronRight size={11} className={isCollapsed ? '' : 'rotate-90'} />
        </Btn>
      )}
      {!isRoot && <Btn title="删除" onClick={onDelete} danger><Trash2 size={11} /></Btn>}
    </div>
  );
}

export { nextStatus };

function Btn({ children, onClick, title, danger }: {
  children: React.ReactNode; onClick: () => void; title: string; danger?: boolean;
}) {
  return (
    <button
      className={`rounded p-1 transition-colors ${
        danger
          ? 'text-slate-400 hover:bg-red-50 hover:text-red-500'
          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
      }`}
      onClick={onClick}
      title={title}
    >
      {children}
    </button>
  );
}
