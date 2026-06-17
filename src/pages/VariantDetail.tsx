import { useEffect, useState } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Dna, AlertTriangle, Database, BarChart3,
  ExternalLink, Shield, Activity, Eye
} from 'lucide-react';
import { api } from '../lib/api.js';
import { ImpactBadge, ClinvarBadge } from '../components/ui/Badges.js';
import type { Variant } from 'shared/types.js';

export default function VariantDetail() {
  const { id, chr, pos, ref, alt } = useParams();
  const location = useLocation() as any;
  const navigate = useNavigate();
  const [variant, setVariant] = useState<Variant | null>(null);
  const [loading, setLoading] = useState(true);
  const position = parseInt(pos || '0');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (location.state?.variantId) {
          const v = await api.getVariant(id!, location.state.variantId);
          setVariant(v);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, location.state?.variantId]);

  if (loading) return <div className="py-20 text-center text-slate-500">加载中...</div>;
  if (!variant) {
    return (
      <div className="card p-10 text-center">
        <Dna className="w-12 h-12 mx-auto text-slate-300" />
        <p className="mt-3 text-slate-600">暂未加载到该变异的详细信息</p>
        <Link to={`/tasks/${id}/variants`} className="mt-4 btn-secondary inline-flex">返回变异列表</Link>
      </div>
    );
  }

  const gnomadPopulations = variant.gnomad ? [
    { label: '总体 (Overall)', value: variant.gnomad.afOverall },
    { label: '非洲 (AFR)', value: variant.gnomad.afAfr },
    { label: '美洲 (AMR)', value: variant.gnomad.afAmr },
    { label: '东亚 (EAS)', value: variant.gnomad.afEas },
    { label: '北欧 (NFE)', value: variant.gnomad.afNfe },
  ] : [];

  const acmgColor: Record<string, string> = {
    'Pathogenic': 'text-red-700 bg-red-50 border-red-200',
    'Likely pathogenic': 'text-orange-700 bg-orange-50 border-orange-200',
    'Uncertain significance': 'text-yellow-700 bg-yellow-50 border-yellow-200',
    'Likely benign': 'text-green-700 bg-green-50 border-green-200',
    'Benign': 'text-emerald-700 bg-emerald-50 border-emerald-200',
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-data-orange/10 flex items-center justify-center text-data-orange">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {variant.chromosome}:{variant.position.toLocaleString()} {variant.ref} → {variant.alt}
              </h3>
              <p className="text-sm text-slate-500 flex items-center gap-3">
                <span className="font-mono">{variant.gene}</span>
                <ImpactBadge impact={variant.impact} />
                <span className="badge bg-blue-50 text-blue-700 border border-blue-200">{variant.variantType}</span>
              </p>
            </div>
          </div>
        </div>
        <Link
          to={`/tasks/${id}/browser/${variant.chromosome}/${variant.position}`}
          className="btn-primary"
        >
          <Eye className="w-4 h-4" />
          在基因组浏览器中查看
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">变异类型</p>
          <p className="mt-2 text-2xl font-display font-bold text-slate-900">{variant.variantType}</p>
          <p className="mt-1 text-sm text-slate-500">{variant.consequence}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">基因型 / AF</p>
          <p className="mt-2 text-2xl font-mono font-bold text-slate-900">{variant.genotype}</p>
          <p className="mt-1 text-sm text-slate-500">AF = {variant.alleleFrequency.toFixed(4)} · 深度 {variant.depth}X</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">质量评分</p>
          <p className="mt-2 text-2xl font-mono font-bold text-brand-700">{variant.quality.toFixed(1)}</p>
          <p className="mt-1 text-sm text-slate-500">Phred-scaled QUAL</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-data-orange" />
              <h4 className="font-semibold text-slate-800">ClinVar 临床注释</h4>
            </div>
            <a href="https://www.ncbi.nlm.nih.gov/clinvar/" target="_blank" rel="noreferrer" className="text-xs text-slate-500 hover:text-brand-600 flex items-center gap-1">
              NCBI ClinVar <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="card-body space-y-4">
            {variant.clinvar ? (
              <>
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1.5">临床意义</p>
                  <ClinvarBadge significance={variant.clinvar.clinicalSignificance} />
                  <span className={`ml-2 badge ${acmgColor[variant.clinvar.clinicalSignificance] || 'bg-slate-100'}`}>
                    ACMG评级
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-500">审核状态</p>
                    <p className="mt-1 text-slate-800">{variant.clinvar.reviewStatus}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Variation ID</p>
                    <p className="mt-1 font-mono text-brand-600">{variant.clinvar.variationId}</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-6">
                <Database className="w-10 h-10 mx-auto text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">该变异在 ClinVar 数据库中暂无记录</p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-600" />
              <h4 className="font-semibold text-slate-800">gnomAD 人群频率</h4>
            </div>
            <a href="https://gnomad.broadinstitute.org/" target="_blank" rel="noreferrer" className="text-xs text-slate-500 hover:text-brand-600 flex items-center gap-1">
              gnomAD v3 <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="card-body space-y-3">
            {variant.gnomad ? (
              gnomadPopulations.map((pop) => (
                <div key={pop.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-slate-600">{pop.label}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-800">
                      {pop.value > 0 ? pop.value.toFixed(6) : '—'}
                      {pop.value > 0 && <span className="text-slate-400 ml-1">({(pop.value * 100).toFixed(4)}%)</span>}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pop.value > 0.05 ? 'bg-green-400' :
                        pop.value > 0.01 ? 'bg-yellow-400' :
                        pop.value > 0.001 ? 'bg-orange-400' : 'bg-red-400'
                      }`}
                      style={{ width: `${Math.min(100, pop.value * 1000)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6">
                <BarChart3 className="w-10 h-10 mx-auto text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">该变异在 gnomAD 数据库中暂无频率记录</p>
              </div>
            )}
            {variant.gnomad && (
              <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                颜色标识：<span className="text-green-600">■</span> 常见 (&gt;5%) · 
                <span className="text-yellow-600">■</span> 低频 (1-5%) · 
                <span className="text-orange-600">■</span> 罕见 (0.1-1%) · 
                <span className="text-red-600">■</span> 极罕见 (&lt;0.1%)
              </p>
            )}
          </div>
        </div>
      </div>

      {variant.predictions && (
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-accent-600" />
              <h4 className="font-semibold text-slate-800">功能预测 (In Silico Predictions)</h4>
            </div>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-3 gap-5">
              <div className="p-4 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-brand-600" />
                  <p className="text-sm font-medium text-slate-700">SIFT</p>
                </div>
                <p className={`font-semibold ${
                  variant.predictions.sift === 'deleterious' ? 'text-red-600' : 'text-green-600'
                }`}>
                  {variant.predictions.sift === 'deleterious' ? '有害 (Deleterious)' : '无害 (Tolerated)'}
                </p>
                <p className="text-xs text-slate-500 mt-1">基于序列同源性预测</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-brand-600" />
                  <p className="text-sm font-medium text-slate-700">PolyPhen-2</p>
                </div>
                <p className={`font-semibold ${
                  variant.predictions.polyphen.includes('damaging') ? 'text-red-600' : 'text-green-600'
                }`}>
                  {variant.predictions.polyphen}
                </p>
                <p className="text-xs text-slate-500 mt-1">基于结构与功能预测</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-brand-600" />
                  <p className="text-sm font-medium text-slate-700">MutationTaster</p>
                </div>
                <p className={`font-semibold ${
                  variant.predictions.mutationTaster.includes('disease') ? 'text-red-600' : 'text-green-600'
                }`}>
                  {variant.predictions.mutationTaster === 'disease_causing' ? '致病 (Disease causing)' : '多态性 (Polymorphism)'}
                </p>
                <p className="text-xs text-slate-500 mt-1">综合预测模型</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h4 className="font-semibold text-slate-800">变异坐标信息</h4>
        </div>
        <div className="card-body grid grid-cols-4 gap-5 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">染色体</p>
            <p className="mt-1 font-mono text-slate-800">{variant.chromosome}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">位置 (0-based)</p>
            <p className="mt-1 font-mono text-slate-800">{variant.position.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">参考碱基 REF</p>
            <p className="mt-1">
              <span className="font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">{variant.ref}</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">变异碱基 ALT</p>
            <p className="mt-1">
              <span className="font-mono px-2 py-0.5 rounded bg-brand-50 text-brand-700">{variant.alt}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
