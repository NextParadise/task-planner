import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, FolderOpen } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';

export function Home() {
  const { projects, loading, loadProjects, createProject, deleteProject } =
    useProjectStore();
  const navigate = useNavigate();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    const project = await createProject(name.trim(), description.trim() || undefined);
    setCreateOpen(false);
    setName('');
    setDescription('');
    navigate(`/project/${project.id}`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteProject(deleteTarget);
    setDeleteTarget(null);
  };

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

  return (
    <div className="mx-auto max-w-5xl p-6">
      {/* 顶栏 */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">我的项目</h1>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} className="mr-1.5" />
          新建项目
        </Button>
      </div>

      {/* 项目列表 */}
      {loading ? (
        <p className="text-center text-slate-400">加载中…</p>
      ) : projects.length === 0 ? (
        <div className="mt-32 text-center text-slate-400">
          <FolderOpen size={48} className="mx-auto mb-3" />
          <p>还没有项目，点击右上角创建</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Card
              key={p.id}
              className="flex cursor-pointer flex-col justify-between transition-shadow hover:shadow-md"
              onClick={() => navigate(`/project/${p.id}`)}
            >
              <div>
                <h2 className="text-lg font-semibold text-slate-800">
                  {p.name}
                </h2>
                {p.description && (
                  <p className="mt-1 text-sm text-slate-500 line-clamp-2">
                    {p.description}
                  </p>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {formatDate(p.createdAt)}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(p.id);
                  }}
                >
                  <Trash2 size={14} className="text-red-500" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 新建项目对话框 */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <h3 className="mb-4 text-lg font-semibold text-slate-800">新建项目</h3>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              项目名称
            </label>
            <Input
              placeholder="输入项目名称"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              描述（可选）
            </label>
            <Textarea
              placeholder="简要描述这个项目"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setCreateOpen(false)}>
            取消
          </Button>
          <Button onClick={handleCreate} disabled={!name.trim()}>
            创建
          </Button>
        </div>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <h3 className="mb-2 text-lg font-semibold text-slate-800">确认删除</h3>
        <p className="mb-5 text-sm text-slate-500">
          删除后该项目及其所有任务和资源将不可恢复，确定要删除吗？
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            取消
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            删除
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
