import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { useTaskStore } from '@/store/taskStore';
import { TaskNodeItem } from './TaskNodeItem';
import type { TaskTreeNode } from '@/utils/treeHelper';

interface TaskTreeListProps {
  nodes: TaskTreeNode[];
  depth?: number;
}

/** 递归渲染任务节点列表 */
function TaskTreeList({ nodes, depth = 0 }: TaskTreeListProps) {
  const { expandedIds } = useTaskStore();

  return (
    <>
      {nodes.map((node) => (
        <div key={node.id}>
          <TaskNodeItem
            node={node}
            depth={depth}
            isRoot={node.parentId === null}
          />
          {node.children.length > 0 && expandedIds.has(node.id) && (
            <TaskTreeList nodes={node.children} depth={depth + 1} />
          )}
        </div>
      ))}
    </>
  );
}

export function TaskTree() {
  const { tree, loading, expandAll, collapseAll } = useTaskStore();

  if (loading) {
    return <p className="p-4 text-center text-sm text-slate-400">加载中…</p>;
  }

  return (
    <div className="flex h-full flex-col">
      {/* 工具栏 */}
      <div className="flex items-center gap-1 border-b border-slate-200 px-3 py-2">
        <span className="flex-1 text-xs font-medium text-slate-500">
          任务树
        </span>
        <button
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          title="全部展开"
          onClick={expandAll}
        >
          <ChevronsUpDown size={14} />
        </button>
        <button
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          title="全部折叠"
          onClick={collapseAll}
        >
          <ChevronsDownUp size={14} />
        </button>
      </div>

      {/* 树内容 */}
      <div className="flex-1 overflow-auto px-1 py-2">
        <TaskTreeList nodes={tree} />
      </div>
    </div>
  );
}
