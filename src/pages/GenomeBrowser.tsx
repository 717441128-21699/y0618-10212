import { useEffect, useState, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Dna, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Info } from 'lucide-react';
import { api } from '../lib/api.js';
import type { BrowserData, BrowserRead } from 'shared/types.js';

const BASE_COLORS: Record<string, string> = {
  A: 'bg-green-500 text-white',
  T: 'bg-red-500 text-white',
  C: 'bg-blue-500 text-white',
  G: 'bg-yellow-500 text-white',
};

const BASE_TEXT_COLORS: Record<string, string> = {
  A: 'text-green-600',
  T: 'text-red-600',
  C: 'text-blue-600',
  G: 'text-yellow-600',
};

export default function GenomeBrowser() {
  const { id, chr, pos } = useParams<{ id: string; chr: string; pos: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<BrowserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [windowSize, setWindowSize] = useState(200);
  const position = parseInt(pos || '0');
  const tracksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const d = await api.getBrowserData(id!, chr!, position);
        setData(d);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, chr, position]);

  const shift = (delta: number) => {
    navigate(`/tasks/${id}/browser/${chr}/${position + delta}`);
  };

  const arrangeReads = (reads: BrowserRead[]) => {
    const rows: BrowserRead[][] = [];
    for (const read of reads) {
      let placed = false;
      for (let i = 0; i < rows.length; i++) {
        const last = rows[i][rows[i].length - 1];
        if (read.start >= last.end - 5) {
          rows[i].push(read);
          placed = true;
          break;
        }
      }
      if (!placed) rows.push([read]);
    }
    return rows;
  };

  if (loading) return <div className="py-20 text-center text-slate-500">加载基因组浏览器...</div>;
  if (!data) return <div className="py-20 text-center text-slate-500">无数据</div>;

  const displayStart = data.start;
  const displayEnd = data.end;
  const displayLength = displayEnd - displayStart;
  const readRows = arrangeReads(data.reads);
  const varPos = data.variants[0]?.position;

  const renderReferenceTrack = () => (
    <div className="bg-white border border-slate-200 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">参考序列 (Reference)</p>
        <p className="text-xs text-slate-400 font-mono">{data.chromosome}:{displayStart.toLocaleString()}-{displayEnd.toLocaleString()}</p>
      </div>
      <div className="flex font-mono text-xs">
        <div className="w-14 text-right pr-3 text-slate-400 text-xs pt-1.5 flex-shrink-0">5'</div>
        <div className="flex gap-px overflow-auto flex-1" ref={tracksRef}>
          {Array.from({ length: displayLength }).map((_, i) => {
            const genomicPos = displayStart + i;
            const base = data.referenceSequence.charAt(i);
            const isVar = varPos === genomicPos;
            return (
              <div
                key={i}
                className={`flex-shrink-0 w-5 h-6 flex items-center justify-center font-semibold text-[11px] rounded-sm ${
                  isVar
                    ? 'bg-red-500 text-white ring-2 ring-red-300 scale-110 z-10'
                    : BASE_COLORS[base] + ' opacity-90'
                }`}
                title={`${data.chromosome}:${genomicPos.toLocaleString()} → ${base}`}
              >
                {base}
              </div>
            );
          })}
        </div>
        <div className="w-14 text-left pl-3 text-slate-400 text-xs pt-1.5 flex-shrink-0">3'</div>
      </div>
    </div>
  );

  const renderReadTrack = () => (
    <div className="bg-white border border-slate-200 rounded-lg p-3">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Reads 堆叠视图 ({data.reads.length} reads)
        </p>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-brand-500"></span> 正链 (+)</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-accent-600"></span> 负链 (-)</span>
        </div>
      </div>

      <div className="flex">
        <div className="w-14 flex-shrink-0"></div>
        <div className="relative flex-1" style={{ minHeight: `${readRows.length * 22 + 10}px` }}>
          {readRows.map((row, rowIdx) => (
            <div key={rowIdx} className="relative h-5 mb-0.5">
              {row.map((read) => {
                const left = ((read.start - displayStart) / displayLength) * 100;
                const width = ((read.end - read.start) / displayLength) * 100;
                if (left + width < 0 || left > 100) return null;
                return (
                  <div
                    key={read.id}
                    className={`absolute top-0 h-5 rounded-sm ${
                      read.strand === '+'
                        ? 'bg-gradient-to-r from-brand-500 to-brand-400'
                        : 'bg-gradient-to-r from-accent-600 to-accent-500'
                    } opacity-80 flex items-center overflow-hidden`}
                    style={{
                      left: `${Math.max(0, left)}%`,
                      width: `${Math.min(100 - Math.max(0, left), width)}%`
                    }}
                    title={`${read.id} | ${read.strand}链 | ${read.start}-${read.end}`}
                  >
                    {read.mismatches.map((mm, mi) => {
                      const mmLeft = ((mm.pos - read.start) / (read.end - read.start)) * 100;
                      return (
                        <div
                          key={mi}
                          className={`absolute top-0 h-full w-1.5 flex items-center justify-center ${
                            mm.pos === varPos ? 'bg-red-600 z-20' : BASE_COLORS[mm.base]
                          }`}
                          style={{ left: `${mmLeft}%` }}
                          title={`${data.chromosome}:${mm.pos} → ${mm.base} (mismatch)`}
                        />
                      );
                    })}
                    {read.strand === '+' && (
                      <ChevronRight className="w-3 h-3 text-white/70 ml-0.5 absolute right-0.5" />
                    )}
                    {read.strand === '-' && (
                      <ChevronLeft className="w-3 h-3 text-white/70 mr-0.5 absolute left-0.5" />
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          {varPos && (
            <div
              className="absolute top-0 bottom-0 w-px bg-red-400 z-10"
              style={{ left: `${((varPos - displayStart) / displayLength) * 100}%` }}
            >
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-red-500 ring-2 ring-red-200"></div>
            </div>
          )}
        </div>
        <div className="w-14 flex-shrink-0"></div>
      </div>
    </div>
  );

  const renderExonTrack = () => (
    <div className="bg-white border border-slate-200 rounded-lg p-3">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">基因结构</p>
      <div className="flex items-center">
        <div className="w-14 flex-shrink-0"></div>
        <div className="relative h-8 flex-1 bg-slate-50 rounded">
          <div className="absolute left-0 right-0 top-1/2 h-px bg-slate-300"></div>
          {data.exons.map((ex, i) => {
            const left = ((ex.start - displayStart) / displayLength) * 100;
            const width = ((ex.end - ex.start) / displayLength) * 100;
            return (
              <div
                key={i}
                className="absolute top-1 h-6 bg-brand-500/80 rounded-sm -translate-y-1/2"
                style={{
                  left: `${Math.max(0, left)}%`,
                  width: `${Math.min(100 - Math.max(0, left), width)}%`
                }}
                title={`Exon ${i + 1}: ${ex.start}-${ex.end}`}
              />
            );
          })}
        </div>
        <div className="w-14 flex-shrink-0"></div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(`/tasks/${id}/variants`)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
              <Dna className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">基因组浏览器</h3>
              <p className="text-sm text-slate-500 font-mono">
                {chr}:{position.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => shift(-50)} className="btn-secondary !px-3 !py-2">
            <ChevronLeft className="w-4 h-4" /> 左移
          </button>
          <div className="flex items-center rounded-lg overflow-hidden border border-slate-200">
            <button onClick={() => setWindowSize(Math.max(60, windowSize - 50))} className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border-r border-slate-200">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-4 py-2 bg-white text-sm font-medium text-slate-700">{windowSize}bp</span>
            <button onClick={() => setWindowSize(Math.min(500, windowSize + 50))} className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border-l border-slate-200">
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          <button onClick={() => shift(50)} className="btn-secondary !px-3 !py-2">
            右移 <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {varPos && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-red-100 bg-red-50/50">
          <Info className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-800">变异位点已高亮</p>
            <p className="text-sm text-red-600 mt-0.5">
              红色竖线和碱基标记指示变异位置 · 点击下方 Dna 图标查看完整注释信息
            </p>
            <Link
              to={`/tasks/${id}/variant/${chr}/${pos}/${data.variants[0].ref}/${data.variants[0].alt}`}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700"
            >
              <Dna className="w-3.5 h-3.5" />
              查看该变异详情
            </Link>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {renderReferenceTrack()}
        {renderExonTrack()}
        {renderReadTrack()}
      </div>

      <div className="card p-4">
        <h4 className="font-semibold text-slate-800 text-sm mb-3">图例说明</h4>
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div>
            <p className="font-medium text-slate-700 mb-2">碱基颜色编码</p>
            <div className="space-y-1.5">
              {['A', 'T', 'C', 'G'].map(b => (
                <div key={b} className="flex items-center gap-2">
                  <span className={`w-6 h-6 flex items-center justify-center rounded text-xs font-bold ${BASE_COLORS[b]}`}>{b}</span>
                  <span className="text-slate-600 text-xs">
                    {b === 'A' && '腺嘌呤 Adenine'}
                    {b === 'T' && '胸腺嘧啶 Thymine'}
                    {b === 'C' && '胞嘧啶 Cytosine'}
                    {b === 'G' && '鸟嘌呤 Guanine'}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-3">
            <p className="font-medium text-slate-700 mb-2">说明</p>
            <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
              <li>参考序列轨道展示该基因组区域的参考碱基序列</li>
              <li>基因结构轨道中的方块为外显子区域，线条为内含子</li>
              <li>蓝色条为正链 (+) reads，青绿色条为负链 (-) reads</li>
              <li>reads 上的彩色小方块代表与参考序列不同的错配碱基</li>
              <li>红色高亮位置为当前选中的变异位点</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
