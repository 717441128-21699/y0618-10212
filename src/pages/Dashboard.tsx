import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Dna, BarChart3, AlertTriangle, PlusCircle, ArrowRight, Activity } from 'lucide-react';
import { useStore } from '../store/app.js';
import { StatCard } from '../components/ui/Badges.js';
import type { AnalysisTask } from '../../shared/types.js';

export default function Dashboard() {
  const { tasks, loading, loadTasks } = useStore();

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const completed = tasks.filter(t => t.status === 'completed');
  const running = tasks.filter(t => t.status === 'running' || t.status === 'pending');
  const totalVariants = tasks.reduce((acc, t) => acc + ((t as any).variantCount || 0), 0);
  const avgMappingRate = completed.length
    ? completed.reduce((acc: number, t: AnalysisTask) => acc + (t.stats?.mappingRate || 0), 0) / completed.length
    : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-5">
        <StatCard
          icon={FlaskConical}
          label="总任务数"
          value={tasks.length}
          sub={`${completed.length} 已完成`}
          tone="primary"
        />
        <StatCard
          icon={Activity}
          label="运行中任务"
          value={running.length}
          sub={running.length ? '任务处理中' : '当前空闲'}
          tone={running.length ? 'warn' : 'default'}
        />
        <StatCard
          icon={Dna}
          label="检出变异总数"
          value={totalVariants.toLocaleString()}
          sub="所有已完成任务"
          tone="accent"
        />
        <StatCard
          icon={BarChart3}
          label="平均比对率"
          value={`${(avgMappingRate * 100).toFixed(1)}%`}
          sub="BWA-MEM 算法"
          tone="primary"
        />
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 card">
          <div className="card-header">
            <h3 className="font-display font-semibold text-slate-900">最近任务</h3>
            <Link to="/tasks" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
              查看全部 <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-4">
            {loading ? (
              <div className="py-12 text-center text-slate-500">加载中...</div>
            ) : tasks.length === 0 ? (
              <div className="py-12 text-center">
                <FlaskConical className="w-12 h-12 mx-auto text-slate-300" />
                <p className="mt-3 text-slate-500">暂无任务，开始创建您的第一个分析任务</p>
                <Link to="/tasks/new" className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700 text-sm font-medium">
                  <PlusCircle className="w-4 h-4" />
                  新建任务
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.slice(0, 5).map((task) => (
                  <Link
                    key={task.id}
                    to={`/tasks/${task.id}`}
                    className="flex items-center justify-between py-3 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        task.status === 'completed' ? 'bg-accent-50 text-accent-600' :
                        task.status === 'failed' ? 'bg-red-50 text-red-600' :
                        'bg-brand-50 text-brand-600'
                      }`}>
                        <Dna className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{task.name}</p>
                        <p className="text-xs text-slate-500">
                          {task.sampleName} · {task.aligner.toUpperCase()} · {task.referenceGenome}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-700">{(task as any).variantCount || 0} 变异</p>
                      <p className="text-xs text-slate-400">{new Date(task.createdAt).toLocaleDateString('zh-CN')}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="font-display font-semibold text-slate-900">快速操作</h3>
          </div>
          <div className="p-4 space-y-3">
            <Link to="/tasks/new" className="block p-4 rounded-xl bg-gradient-to-br from-brand-50 to-brand-100/50 hover:from-brand-100 hover:to-brand-200/50 transition-colors group">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-brand-800">上传测序数据</p>
                  <p className="text-xs text-brand-600 mt-0.5">FASTQ 格式 · 支持双端</p>
                </div>
                <PlusCircle className="w-6 h-6 text-brand-600 group-hover:scale-110 transition-transform" />
              </div>
            </Link>
            <div className="p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-800">查看文档</p>
                  <p className="text-xs text-slate-500 mt-0.5">BWA/STAR 使用指南</p>
                </div>
                <BarChart3 className="w-5 h-5 text-slate-400" />
              </div>
            </div>
            <div className="p-4 rounded-xl border border-amber-100 bg-amber-50/50">
              <div className="flex gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-800 text-sm">hg38 参考基因组</p>
                  <p className="text-xs text-amber-600 mt-1">
                    推荐使用 GRCh38 进行人类基因组比对以获取最新注释信息
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
