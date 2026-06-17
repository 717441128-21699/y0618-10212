import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import {
  FlaskConical, ArrowLeft, Dna, FileDown, Table, Eye,
  Loader2, Activity, BarChart3, Target, Zap
} from 'lucide-react';
import { api } from '../lib/api.js';
import { StatusBadge, ProgressBar, StatCard } from '../components/ui/Badges.js';
import type { AnalysisTask } from '../../shared/types.js';

const ALIGNER_LABEL: Record<string, string> = {
  bwa: 'BWA-MEM', star: 'STAR', hisat2: 'HISAT2'
};

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<(AnalysisTask & { variantCount?: number }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await api.getTask(id!);
        setTask(data);
      } finally {
        setLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }
  if (!task) return <div className="text-center py-20 text-slate-500">任务不存在</div>;

  const stats = task.stats;
  const mappingData = stats ? [
    { name: '唯一比对', value: stats.uniquelyMapped, color: '#16C79A' },
    { name: '多重比对', value: stats.multiMapped, color: '#3a7bf5' },
    { name: '未比对', value: stats.unmappedReads, color: '#94a3b8' },
  ] : [];

  const coverageDistData = stats?.coverageDistribution.map((v, i) => ({
    depth: i, count: v
  })) || [];

  const qualityData = stats?.qualityDistribution.map((v, i) => ({
    cycle: i + 1, quality: v
  })) || [];

  const coverageBars = stats ? [
    { name: '≥1x', value: stats.coverageAtLeast1x * 100, color: '#16C79A' },
    { name: '≥10x', value: stats.coverageAtLeast10x * 100, color: '#3a7bf5' },
    { name: '≥30x', value: stats.coverageAtLeast30x * 100, color: '#FF6B35' },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 flex items-center gap-2">
                {task.name}
                <StatusBadge status={task.status} />
              </h3>
              <p className="text-sm text-slate-500">
                {task.sampleName} · {task.referenceGenome.toUpperCase()} · {ALIGNER_LABEL[task.aligner]}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to={`/tasks/${task.id}/variants`} className="btn-secondary">
            <Table className="w-4 h-4" />
            查看变异列表
          </Link>
          {task.status === 'completed' && (
            <>
              <button onClick={() => api.exportVariants(task.id, 'vcf')} className="btn-secondary">
                <FileDown className="w-4 h-4" />
                导出 VCF
              </button>
              <button onClick={() => api.exportVariants(task.id, 'xlsx')} className="btn-primary">
                <FileDown className="w-4 h-4" />
                导出 Excel
              </button>
            </>
          )}
        </div>
      </div>

      {task.status !== 'completed' && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-600" />
              <p className="font-medium text-slate-800">任务执行进度</p>
            </div>
            <span className="text-sm font-mono text-slate-600">{task.progress}%</span>
          </div>
          <ProgressBar value={task.progress} />
          <p className="mt-2 text-xs text-slate-500">
            {task.status === 'pending' && '任务正在等待计算资源...'}
            {task.status === 'running' && '正在执行序列比对与变异检测流程...'}
          </p>
        </div>
      )}

      {task.status === 'completed' && stats && (
        <>
          <div className="grid grid-cols-5 gap-5">
            <StatCard icon={Target} label="总 Reads 数" value={stats.totalReads.toLocaleString()} tone="primary" />
            <StatCard icon={Dna} label="比对率" value={`${(stats.mappingRate * 100).toFixed(2)}%`} tone="accent" />
            <StatCard icon={BarChart3} label="平均覆盖深度" value={`${stats.meanCoverage.toFixed(1)}X`} sub={`中位数 ${stats.medianCoverage.toFixed(0)}X`} tone="primary" />
            <StatCard icon={Zap} label="≥30X 覆盖度" value={`${(stats.coverageAtLeast30x * 100).toFixed(1)}%`} tone="warn" />
            <StatCard icon={Eye} label="检出变异" value={(task as any).variantCount || 0} sub="SNP + Indel" tone="accent" />
          </div>

          <div className="grid grid-cols-3 gap-5">
            <div className="card">
              <div className="card-header">
                <h4 className="font-semibold text-slate-800 text-sm">比对结果分类</h4>
              </div>
              <div className="card-body h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={mappingData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {mappingData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => v.toLocaleString()}
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }}
                    />
                    <Legend iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card col-span-2">
              <div className="card-header">
                <h4 className="font-semibold text-slate-800 text-sm">覆盖深度分布</h4>
              </div>
              <div className="card-body h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={coverageDistData.slice(0, 80)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="depth" tick={{ fontSize: 11 }} stroke="#94a3b8" label={{ value: '深度 (X)', position: 'insideBottom', offset: -5, fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }}
                      labelFormatter={(v) => `${v}X 深度`}
                    />
                    <Bar dataKey="count" fill="url(#covGrad)" radius={[2, 2, 0, 0]} />
                    <defs>
                      <linearGradient id="covGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#16C79A" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#0F3460" stopOpacity={0.7} />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-5">
            <div className="card">
              <div className="card-header">
                <h4 className="font-semibold text-slate-800 text-sm">覆盖度达标比例</h4>
              </div>
              <div className="card-body h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={coverageBars} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v) => `${v}%`} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" width={50} />
                    <Tooltip
                      formatter={(v: number) => `${v.toFixed(1)}%`}
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                      {coverageBars.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card col-span-2">
              <div className="card-header">
                <h4 className="font-semibold text-slate-800 text-sm">测序质量分布 (Phred Quality)</h4>
              </div>
              <div className="card-body h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={qualityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="cycle" tick={{ fontSize: 11 }} stroke="#94a3b8" label={{ value: 'Read 位置 (bp)', position: 'insideBottom', offset: -5, fontSize: 11 }} />
                    <YAxis domain={[0, 45]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }}
                      labelFormatter={(v) => `位置 ${v}bp`}
                    />
                    <Line
                      type="monotone"
                      dataKey="quality"
                      stroke="#0F3460"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, fill: '#FF6B35' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <Link to={`/tasks/${task.id}/variants`} className="btn-accent w-full justify-center py-4 text-base">
            <Table className="w-5 h-5" />
            查看变异检测结果（共 {(task as any).variantCount || 0} 条） →
          </Link>
        </>
      )}
    </div>
  );
}
