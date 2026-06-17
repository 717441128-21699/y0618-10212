import { useEffect, useState, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Filter, FileDown, Search, ArrowUpDown, Eye, Dna, ChevronDown
} from 'lucide-react';
import { api } from '../lib/api.js';
import { ImpactBadge, ClinvarBadge } from '../components/ui/Badges.js';
import type { Variant, VariantFilters, VariantType, ImpactLevel } from '../../shared/types.js';

const CHROMS = ['chr1', 'chr2', 'chr3', 'chr7', 'chr11', 'chr13', 'chr17', 'chr19', 'chrX'];
const VAR_TYPES: { value: VariantType; label: string }[] = [
  { value: 'SNP', label: 'SNP 单核苷酸变异' },
  { value: 'INS', label: 'Insertion 插入' },
  { value: 'DEL', label: 'Deletion 缺失' },
];
const IMPACTS: { value: ImpactLevel; label: string }[] = [
  { value: 'HIGH', label: '高影响' },
  { value: 'MODERATE', label: '中影响' },
  { value: 'LOW', label: '低影响' },
  { value: 'MODIFIER', label: '修饰' },
];

type SortKey = 'position' | 'gene' | 'alleleFrequency' | 'quality' | 'depth';

export default function VariantList() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [variants, setVariants] = useState<Variant[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<VariantFilters>({});
  const [showFilters, setShowFilters] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('position');
  const [sortAsc, setSortAsc] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const result = await api.listVariants(id!, { ...filters, search });
        setVariants(result);
      } finally {
        setLoading(false);
      }
    };
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [id, filters, search]);

  const sorted = useMemo(() => {
    const arr = [...variants];
    arr.sort((a, b) => {
      let av: any = a[sortKey];
      let bv: any = b[sortKey];
      if (sortKey === 'gene') { av = (av || '').toLowerCase(); bv = (bv || '').toLowerCase(); }
      if (av < bv) return sortAsc ? -1 : 1;
      if (av > bv) return sortAsc ? 1 : -1;
      return 0;
    });
    return arr;
  }, [variants, sortKey, sortAsc]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortAsc(!sortAsc);
    else { setSortKey(k); setSortAsc(true); }
  };

  const toggleType = (v: VariantType) => {
    const cur = filters.variantType || [];
    setFilters({ ...filters, variantType: cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v] });
  };
  const toggleImpact = (v: ImpactLevel) => {
    const cur = filters.impact || [];
    setFilters({ ...filters, impact: cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v] });
  };
  const clearFilters = () => setFilters({});

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(`/tasks/${id}`)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-50 flex items-center justify-center text-accent-600">
              <Dna className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">变异检测结果</h3>
              <p className="text-sm text-slate-500">
                共 {sorted.length} 条变异 · SNP/Indel
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowFilters(!showFilters)} className={`btn-secondary ${showFilters ? 'ring-2 ring-brand-500/30 bg-brand-50' : ''}`}>
            <Filter className="w-4 h-4" /> 筛选
          </button>
          <button onClick={() => api.exportVariants(id!, 'vcf')} className="btn-secondary">
            <FileDown className="w-4 h-4" /> VCF
          </button>
          <button onClick={() => api.exportVariants(id!, 'xlsx')} className="btn-primary">
            <FileDown className="w-4 h-4" /> 导出 Excel
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-slate-800 text-sm">筛选条件</h4>
            <button onClick={clearFilters} className="text-xs text-slate-500 hover:text-red-500">清除全部</button>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div className="col-span-1">
              <label className="label-base text-xs">搜索基因 / 位置</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  className="input-base pl-9 py-2 text-sm"
                  placeholder="BRCA1, chr17..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label-base text-xs">染色体</label>
              <select
                className="input-base py-2 text-sm"
                value={filters.chromosome || ''}
                onChange={(e) => setFilters({ ...filters, chromosome: e.target.value || undefined })}
              >
                <option value="">全部染色体</option>
                {CHROMS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="label-base text-xs">最小 AF</label>
              <input
                type="number"
                step="0.01"
                min="0" max="1"
                className="input-base py-2 text-sm"
                placeholder="0.00"
                value={filters.minAf ?? ''}
                onChange={(e) => setFilters({ ...filters, minAf: e.target.value ? parseFloat(e.target.value) : undefined })}
              />
            </div>

            <div>
              <label className="label-base text-xs">最大 AF</label>
              <input
                type="number"
                step="0.01"
                min="0" max="1"
                className="input-base py-2 text-sm"
                placeholder="1.00"
                value={filters.maxAf ?? ''}
                onChange={(e) => setFilters({ ...filters, maxAf: e.target.value ? parseFloat(e.target.value) : undefined })}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <div>
              <label className="label-base text-xs mb-2">变异类型</label>
              <div className="flex flex-wrap gap-2">
                {VAR_TYPES.map(t => (
                  <button
                    key={t.value}
                    onClick={() => toggleType(t.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      filters.variantType?.includes(t.value)
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label-base text-xs mb-2">影响程度</label>
              <div className="flex flex-wrap gap-2">
                {IMPACTS.map(t => (
                  <button
                    key={t.value}
                    onClick={() => toggleImpact(t.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      filters.impact?.includes(t.value)
                        ? 'bg-accent-600 text-white border-accent-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-340px)]">
          <table className="w-full table-zebra text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase whitespace-nowrap cursor-pointer" onClick={() => toggleSort('position')}>
                  <div className="flex items-center gap-1">位置 <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">REF/ALT</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">类型</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase cursor-pointer" onClick={() => toggleSort('gene')}>
                  <div className="flex items-center gap-1">基因 <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">影响</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase cursor-pointer" onClick={() => toggleSort('alleleFrequency')}>
                  <div className="flex items-center gap-1 justify-end">AF <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase cursor-pointer" onClick={() => toggleSort('depth')}>
                  <div className="flex items-center gap-1 justify-end">深度 <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">ClinVar</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr><td colSpan={9} className="px-4 py-16 text-center text-slate-500">加载中...</td></tr>
              )}
              {!loading && sorted.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-16 text-center text-slate-500">未找到符合条件的变异</td></tr>
              )}
              {sorted.map((v) => (
                <tr key={v.id} className="group">
                  <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                    {v.chromosome}:{v.position.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">{v.ref}</span>
                      <ChevronDown className="w-3 h-3 text-slate-400 rotate-270" />
                      <span className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 text-xs font-medium">{v.alt}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${
                      v.variantType === 'SNP' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                      v.variantType === 'INS' ? 'bg-green-50 text-green-700 border border-green-200' :
                      'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {v.variantType}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{v.gene || '—'}</td>
                  <td className="px-4 py-3"><ImpactBadge impact={v.impact} /></td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {v.alleleFrequency.toFixed(4)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{v.depth}X</td>
                  <td className="px-4 py-3">
                    {v.clinvar ? <ClinvarBadge significance={v.clinvar.clinicalSignificance} /> : <span className="text-slate-400 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <Link
                        to={`/tasks/${id}/browser/${v.chromosome}/${v.position}`}
                        className="p-1.5 rounded-lg hover:bg-brand-50 text-brand-600"
                        title="基因组浏览器"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <Link
                        to={`/tasks/${id}/variant/${v.chromosome}/${v.position}/${v.ref}/${v.alt}`}
                        state={{ variantId: v.id }}
                        className="p-1.5 rounded-lg hover:bg-accent-50 text-accent-600"
                        title="查看详情"
                      >
                        <Dna className="w-4 h-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
