import { useEffect } from 'react';
import { BookOpen, Trash2, Download, Plus } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { useTemplateStore } from '@/store/templateStore';
import { useTaskStore } from '@/store/taskStore';
import { countTemplateNodes } from '@/db/templateDb';

interface TemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

export function TemplateDialog({ open, onOpenChange, projectId }: TemplateDialogProps) {
  const { templates, loading, loadTemplates, createTemplateFromTask, deleteTemplate, insertTemplate, createBuiltInTemplatesIfEmpty } = useTemplateStore();
  const { selectedTaskId, loadTree } = useTaskStore();

  useEffect(() => {
    if (open) {
      createBuiltInTemplatesIfEmpty().then(() => loadTemplates());
    }
  }, [open, createBuiltInTemplatesIfEmpty, loadTemplates]);

  const handleInsert = async (templateId: string, parentId: string | null) => {
    await insertTemplate(templateId, projectId, parentId);
    await loadTree(projectId);
    onOpenChange(false);
  };

  const handleCreateFromTask = async () => {
    if (!selectedTaskId) return;
    await createTemplateFromTask(selectedTaskId);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-md">
      <h3 className="mb-4 text-lg font-semibold text-slate-800">
        <BookOpen size={18} className="mr-1.5 inline" />
        任务模板
      </h3>

      {/* 从当前任务创建 */}
      {selectedTaskId && (
        <div className="mb-4 border-b border-slate-200 pb-3">
          <Button variant="secondary" size="sm" onClick={handleCreateFromTask}>
            <Plus size={14} className="mr-1" />
            从当前选中任务创建模板
          </Button>
        </div>
      )}

      {/* 模板列表 */}
      {loading ? (
        <p className="py-4 text-center text-sm text-slate-400">加载中…</p>
      ) : templates.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">暂无模板</p>
      ) : (
        <div className="max-h-80 space-y-2 overflow-auto">
          {templates.map((t) => (
            <div
              key={t.id}
              className="rounded-md border border-slate-200 p-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-800">{t.name}</p>
                  {t.description && (
                    <p className="mt-0.5 text-xs text-slate-400">{t.description}</p>
                  )}
                  <p className="mt-1 text-xs text-slate-400">
                    {countTemplateNodes(t.nodes)} 个节点
                  </p>
                </div>
                <button
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500"
                  onClick={() => deleteTemplate(t.id)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="mt-2 flex gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  className="text-xs"
                  onClick={() => handleInsert(t.id, null)}
                >
                  <Download size={12} className="mr-1" />
                  插入根级
                </Button>
                {selectedTaskId && (
                  <Button
                    size="sm"
                    className="text-xs"
                    onClick={() => handleInsert(t.id, selectedTaskId)}
                  >
                    <Download size={12} className="mr-1" />
                    插入为子任务
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <Button variant="secondary" onClick={() => onOpenChange(false)}>
          关闭
        </Button>
      </div>
    </Dialog>
  );
}
