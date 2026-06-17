import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, FlaskConical, Dna, Eye, ArrowUpDown, Clock } from 'lucide-react';
import { useStore } from '../store/app.js';
import { StatusBadge, ProgressBar } from '../components/ui/Badges.js';
import type { AnalysisTask, TaskStatus } from '../../shared/types.js';

const ALIGNER_LABEL: Record<string, string> = {
  bwa: 'BWA-MEM',
  star: 'STAR',
  hisat2: 'HISAT2'
};

export default function TaskList() {
  const { tasks, loading, loadTasks } = useStore();

  useEffect(() => {
    loadTasks();
    const interval = setInterval(loadTasks, 5000);
    return () => clearInterval(interval);
  }, [loadTasks]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">所有分析任务</h3>
            <p className="text-sm text-slate-500">管理您的测序数据分析任务</p>
          </div>
        </div>
        <Link to="/tasks/new" className="btn-primary">
          <PlusCircle className="w-4 h-4" />
          新建任务
        </Link>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full table-zebra">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">任务</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">样本</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">参考基因组</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">比对器</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">状态</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider w-40">进度</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">变异数</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">创建时间</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={9} className="px-6 py-12 text-center text-slate-500">加载中...</td>
              </tr>
            )}
            {!loading && tasks.length === 0 && (
              <tr>
                <td colSpan={9} className="px-6 py-16 text-center">
                  <FlaskConical className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="mt-3 text-slate-500">暂无任务</p>
                </td>
              </tr>
            )}
            {tasks.map((task: AnalysisTask & { variantCount?: number }) => (
              <tr key={task.id} className="transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
                      <Dna className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{task.name}</p>
                      <p className="text-xs text-slate-500">ID: {task.id}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm font-mono text-slate-700">{task.sampleName}</td>
                <td className="px-6 py-4">
                  <span className="badge bg-slate-100 text-slate-700 border border-slate-200 font-mono">
                    {task.referenceGenome.toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-slate-700">{ALIGNER_LABEL[task.aligner] || task.aligner}</td>
                <td className="px-6 py-4">
                  <StatusBadge status={task.status as TaskStatus} />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <ProgressBar value={task.progress} className="w-24" />
                    <span className="text-xs font-medium text-slate-600 tabular-nums">{task.progress}%</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm font-medium text-slate-700 tabular-nums">
                  {task.status === 'completed' ? (task as any).variantCount || 0 : '—'}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(task.createdAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <Link
                    to={`/tasks/${task.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-brand-600 hover:bg-brand-50 rounded-lg font-medium transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    查看
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
