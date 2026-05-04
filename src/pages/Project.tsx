import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function Project() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-5xl p-6">
      <Button variant="ghost" onClick={() => navigate('/')}>
        <ArrowLeft size={16} className="mr-1.5" />
        返回首页
      </Button>
      <div className="mt-8 text-center text-slate-400">
        <p className="text-lg">项目工作区 (id: {id}) — 切片 2 实现</p>
      </div>
    </div>
  );
}
