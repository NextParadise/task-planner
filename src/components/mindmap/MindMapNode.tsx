import { ChevronRight, Bell, Paperclip } from 'lucide-react';
import { cn } from '@/utils/cn';
import { isOverdue, isDueSoon } from '@/utils/timeHelper';
import type { MindMapNodeLayout } from '@/utils/mindMapLayout';

interface MindMapNodeProps {
  node: MindMapNodeLayout;
  selected: boolean;
  onSelect: (taskId: string) => void;
  onToggleCollapse: (taskId: string) => void;
}

const statusStyles: Record<string, { bg: string; text: string; label: string }> = {
  todo: { bg: 'bg-slate-100', text: 'text-slate-500', label: '待办' },
  doing: { bg: 'bg-blue-100', text: 'text-blue-600', label: '进行中' },
  done: { bg: 'bg-green-100', text: 'text-green-600', label: '已完成' },
  paused: { bg: 'bg-amber-100', text: 'text-amber-600', label: '暂停' },
};

export function MindMapNode({ node, selected, onSelect, onToggleCollapse }: MindMapNodeProps) {
  const st = statusStyles[node.task.status] ?? statusStyles.todo;
  const overdue = isOverdue(node.task);
  const dueSoon = isDueSoon(node.task);
  const hasResources = node.task.linkedResourceIds.length > 0;
  const hasReminder = node.task.schedule?.reminderAt !== undefined;

  return (
    <div
      className={cn(
        'absolute cursor-pointer select-none rounded-lg border bg-white px-3 py-2 shadow-sm transition-shadow hover:shadow-md',
        selected
          ? 'border-blue-500 ring-2 ring-blue-200'
          : 'border-slate-200'
      )}
      style={{
        transform: `translate(${node.x}px, ${node.y}px)`,
        width: node.width,
        minHeight: node.height,
      }}
      onClick={() => onSelect(node.taskId)}
    >
      {/* 标题 */}
      <p className="line-clamp-2 text-sm font-medium text-slate-800">
        {node.title}
      </p>

      {/* 状态 + 指标行 */}
      <div className="mt-1.5 flex items-center gap-1.5">
        <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', st.bg, st.text)}>
          {st.label}
        </span>

        {overdue && (
          <span className="text-[10px] font-medium text-red-500">逾期</span>
        )}
        {!overdue && dueSoon && (
          <span className="text-[10px] font-medium text-blue-500">今日</span>
        )}

        {hasResources && (
          <span className="flex items-center text-[10px] text-slate-400">
            <Paperclip size={9} className="mr-0.5" />
            {node.task.linkedResourceIds.length}
          </span>
        )}
        {hasReminder && <Bell size={9} className="text-slate-400" />}
      </div>

      {/* 折叠按钮 */}
      {node.hasChildren && (
        <button
          className={cn(
            'absolute -right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border bg-white text-slate-400 shadow-sm hover:bg-slate-50 hover:text-slate-600'
          )}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse(node.taskId);
          }}
        >
          {node.collapsed ? (
            <span className="text-[9px] font-bold">{node.childrenCount}</span>
          ) : (
            <ChevronRight size={12} className="rotate-90" />
          )}
        </button>
      )}
    </div>
  );
}
