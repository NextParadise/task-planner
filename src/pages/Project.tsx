import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Network } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';
import { useTaskStore } from '@/store/taskStore';
import { useResourceStore } from '@/store/resourceStore';
import { useReminderStore } from '@/store/reminderStore';
import { Button } from '@/components/ui/Button';
import { ThreeColumnLayout } from '@/components/layout/ThreeColumnLayout';
import { TaskTree } from '@/components/task/TaskTree';
import { TaskDetailPanel } from '@/components/task/TaskDetailPanel';
import { ResourceLibrary } from '@/components/resource/ResourceLibrary';

export function Project() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { projects, loadProjects } = useProjectStore();
  const { loadTree } = useTaskStore();
  const { loadResources } = useResourceStore();
  const { refresh: refreshReminders } = useReminderStore();

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (id) {
      loadTree(id);
      loadResources(id);
      refreshReminders(id);
    }
  }, [id, loadTree, loadResources, refreshReminders]);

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
          left={id ? <ResourceLibrary projectId={id} /> : null}
          center={<TaskTree />}
          right={<TaskDetailPanel />}
        />
      </div>
    </div>
  );
}
