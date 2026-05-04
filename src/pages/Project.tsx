import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, List, Network, BookOpen } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useProjectStore } from '@/store/projectStore';
import { useTaskStore } from '@/store/taskStore';
import { useResourceStore } from '@/store/resourceStore';
import { useReminderStore } from '@/store/reminderStore';
import { useMindMapStore } from '@/store/mindMapStore';
import { Button } from '@/components/ui/Button';
import { ThreeColumnLayout } from '@/components/layout/ThreeColumnLayout';
import { DraggableTaskTree } from '@/components/task/DraggableTaskTree';
import { TaskDetailPanel } from '@/components/task/TaskDetailPanel';
import { ResourceLibrary } from '@/components/resource/ResourceLibrary';
import { MindMapView } from '@/components/mindmap/MindMapView';
import { TemplateDialog } from '@/components/template/TemplateDialog';

export function Project() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { projects, loadProjects } = useProjectStore();
  const { flat, loadTree, selectTask, selectedTaskId } = useTaskStore();
  const { loadResources } = useResourceStore();
  const { refresh: refreshReminders } = useReminderStore();
  const { selectedView, setSelectedView, hydrate } = useMindMapStore();
  const [templateOpen, setTemplateOpen] = useState(false);

  useEffect(() => {
    hydrate();
    loadProjects();
  }, [loadProjects, hydrate]);

  useEffect(() => {
    if (id) {
      loadTree(id);
      loadResources(id);
      refreshReminders(id);
    }
  }, [id, loadTree, loadResources, refreshReminders]);

  const project = projects.find((p) => p.id === id);

  const viewToggle = (
    <div className="flex items-center gap-0.5 rounded-md bg-slate-100 p-0.5">
      <button
        className={cn(
          'flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors',
          selectedView === 'tree'
            ? 'bg-white font-medium text-slate-800 shadow-sm'
            : 'text-slate-500 hover:text-slate-700'
        )}
        onClick={() => setSelectedView('tree')}
      >
        <List size={12} />
        任务树
      </button>
      <button
        className={cn(
          'flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors',
          selectedView === 'mindmap'
            ? 'bg-white font-medium text-slate-800 shadow-sm'
            : 'text-slate-500 hover:text-slate-700'
        )}
        onClick={() => setSelectedView('mindmap')}
      >
        <Network size={12} />
        思维导图
      </button>
    </div>
  );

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
        {viewToggle}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setTemplateOpen(true)}
          title="任务模板"
        >
          <BookOpen size={14} className="mr-1" />
          模板
        </Button>
      </header>

      {/* 三栏布局 */}
      <div className="flex-1 overflow-hidden">
        <ThreeColumnLayout
          left={id ? <ResourceLibrary projectId={id} /> : null}
          center={
            selectedView === 'tree' ? (
              <DraggableTaskTree />
            ) : (
              <MindMapView
                tasks={flat}
                selectedTaskId={selectedTaskId}
                onSelectTask={selectTask}
              />
            )
          }
          right={<TaskDetailPanel />}
        />
      </div>

      {id && (
        <TemplateDialog
          open={templateOpen}
          onOpenChange={setTemplateOpen}
          projectId={id}
        />
      )}
    </div>
  );
}
