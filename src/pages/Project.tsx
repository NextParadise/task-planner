import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Network } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';
import { useTaskStore } from '@/store/taskStore';
import { Button } from '@/components/ui/Button';
import { ThreeColumnLayout } from '@/components/layout/ThreeColumnLayout';
import { TaskTree } from '@/components/task/TaskTree';

export function Project() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { projects, loadProjects } = useProjectStore();
  const { loadTree } = useTaskStore();

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (id) loadTree(id);
  }, [id, loadTree]);

  const project = projects.find((p) => p.id === id);

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
          <ArrowLeft size={16} />
        </Button>
        <h1 className="flex-1 truncate text-base font-semibold text-slate-800">
          {project?.name ?? '加载中…'}
        </h1>
        <Button variant="ghost" size="sm" disabled title="思维导图（切片6）">
          <Network size={16} className="mr-1" />
          思维导图
        </Button>
      </header>

      {/* 三栏布局 */}
      <div className="flex-1 overflow-hidden">
        <ThreeColumnLayout
          left={
            <div className="flex h-full items-center justify-center bg-slate-50 p-4">
              <p className="text-sm text-slate-400">资源库 — 切片4</p>
            </div>
          }
          center={<TaskTree />}
          right={
            <div className="flex h-full items-center justify-center bg-slate-50 p-4">
              <p className="text-sm text-slate-400">节点详情 — 切片3</p>
            </div>
          }
        />
      </div>
    </div>
  );
}
