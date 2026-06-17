import type { TaskStatus, ImpactLevel } from '../../../shared/types.js';
import { Clock, Loader2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';

const STATUS_CONFIG: Record<TaskStatus, { label: string; cls: string; icon: any }> = {
  pending: { label: '排队中', cls: 'status-badge-pending', icon: Clock },
  running: { label: '运行中', cls: 'status-badge-running', icon: Loader2 },
  completed: { label: '已完成', cls: 'status-badge-completed', icon: CheckCircle2 },
  failed: { label: '失败', cls: 'status-badge-failed', icon: XCircle },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <span className={`badge ${cfg.cls}`}>
      <Icon className={`w-3 h-3 ${status === 'running' ? 'animate-spin' : ''}`} />
      {cfg.label}
    </span>
  );
}

const IMPACT_CONFIG: Record<ImpactLevel, { label: string; cls: string }> = {
  HIGH: { label: '高影响', cls: 'impact-badge-HIGH' },
  MODERATE: { label: '中影响', cls: 'impact-badge-MODERATE' },
  LOW: { label: '低影响', cls: 'impact-badge-LOW' },
  MODIFIER: { label: '修饰', cls: 'impact-badge-MODIFIER' },
};

export function ImpactBadge({ impact }: { impact: ImpactLevel }) {
  const cfg = IMPACT_CONFIG[impact];
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

export function ClinvarBadge({ significance }: { significance: string }) {
  const sig = significance.toLowerCase();
  let cls = 'bg-slate-100 text-slate-600 border border-slate-200';
  if (sig.includes('pathogenic')) cls = 'bg-red-50 text-red-700 border border-red-200';
  else if (sig.includes('benign')) cls = 'bg-green-50 text-green-700 border border-green-200';
  else if (sig.includes('uncertain')) cls = 'bg-yellow-50 text-yellow-700 border border-yellow-200';
  return <span className={`badge ${cls}`}>{significance}</span>;
}

export const ProgressBar = ({ value, className = '' }: { value: number; className?: string }) => (
  <div className={`h-2 rounded-full bg-slate-100 overflow-hidden ${className}`}>
    <div
      className="h-full bg-gradient-to-r from-accent-500 to-brand-500 transition-all duration-500"
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

export const StatCard = ({
  icon: Icon, label, value, sub, tone = 'default'
}: { icon: any; label: string; value: string | number; sub?: string; tone?: 'default' | 'primary' | 'accent' | 'warn' }) => {
  const toneStyles = {
    default: 'from-slate-50 to-white text-slate-600',
    primary: 'from-brand-50 to-white text-brand-600',
    accent: 'from-accent-50 to-white text-accent-600',
    warn: 'from-orange-50 to-white text-orange-600',
  };
  return (
    <div className="card p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${toneStyles[tone]} flex items-center justify-center`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
