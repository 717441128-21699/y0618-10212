import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Dna, FlaskConical, CheckCircle2, X, Loader2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useStore } from '../store/app.js';
import type { ReferenceGenome, Aligner } from '../../shared/types.js';

const GENOMES: { value: ReferenceGenome; label: string; desc: string }[] = [
  { value: 'hg38', label: 'GRCh38 / hg38', desc: '人类参考基因组最新版本' },
  { value: 'hg19', label: 'GRCh37 / hg19', desc: '人类参考基因组经典版本' },
  { value: 'mm10', label: 'GRCm38 / mm10', desc: '小鼠参考基因组' },
];

const ALIGNERS: { value: Aligner; label: string; desc: string }[] = [
  { value: 'bwa', label: 'BWA-MEM', desc: '适用于DNA-Seq，准确快速' },
  { value: 'star', label: 'STAR', desc: '适用于RNA-Seq，剪接比对' },
  { value: 'hisat2', label: 'HISAT2', desc: '适用于RNA-Seq，快速灵敏' },
];

export default function NewTask() {
  const navigate = useNavigate();
  const { loadTasks } = useStore();

  const [name, setName] = useState('');
  const [sampleName, setSampleName] = useState('');
  const [genome, setGenome] = useState<ReferenceGenome>('hg38');
  const [aligner, setAligner] = useState<Aligner>('bwa');
  const [r1File, setR1File] = useState<File | null>(null);
  const [r2File, setR2File] = useState<File | null>(null);
  const [r1Progress, setR1Progress] = useState(0);
  const [r2Progress, setR2Progress] = useState(0);
  const [r1Uploaded, setR1Uploaded] = useState<string | null>(null);
  const [r2Uploaded, setR2Uploaded] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const r1InputRef = useRef<HTMLInputElement>(null);
  const r2InputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File, isR1: boolean) => {
    if (isR1) {
      setR1File(file);
      setR1Progress(0);
      try {
        const result = await api.uploadFile(file, setR1Progress);
        setR1Uploaded(result.filename);
      } catch (e) {
        console.error(e);
      }
    } else {
      setR2File(file);
      setR2Progress(0);
      try {
        const result = await api.uploadFile(file, setR2Progress);
        setR2Uploaded(result.filename);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleDrop = (e: React.DragEvent, isR1: boolean) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file, isR1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!r1Uploaded || !name || !sampleName) return;
    setSubmitting(true);
    try {
      const task = await api.createTask({
        name,
        sampleName,
        referenceGenome: genome,
        aligner,
        r1File: r1Uploaded,
        r2File: r2Uploaded || undefined
      });
      await loadTasks();
      navigate(`/tasks/${task.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const FileUploadBox = ({
    label, isR1, file, progress, uploaded, refInput
  }: any) => (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => handleDrop(e, isR1)}
      onClick={() => refInput.current?.click()}
      className={`relative border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all
        ${dragActive ? 'border-brand-500 bg-brand-50' :
          uploaded ? 'border-accent-400 bg-accent-50/30' :
          'border-slate-300 bg-white hover:border-brand-400 hover:bg-slate-50'}`}
    >
      <input
        ref={refInput}
        type="file"
        className="hidden"
        accept=".fastq,.fastq.gz,.fq,.fq.gz"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelect(f, isR1);
        }}
      />
      <div className="text-center">
        {uploaded ? (
          <CheckCircle2 className="w-12 h-12 mx-auto text-accent-500" />
        ) : (
          <Upload className="w-12 h-12 mx-auto text-slate-400" />
        )}
        <p className="mt-3 font-medium text-slate-800">
          {file ? file.name : label}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {uploaded ? '上传完成' : '拖拽文件到此处或点击选择'}
        </p>
        {file && (
          <p className="mt-1 text-xs text-slate-400">
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        )}
        {(progress > 0 && !uploaded) && (
          <div className="mt-4 max-w-xs mx-auto">
            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-accent-500 to-brand-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">上传中 {progress}%</p>
          </div>
        )}
        {file && !uploaded && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setR1File(null);
              setR2File(null);
            }}
            className="mt-3 inline-flex items-center gap-1 text-sm text-red-500 hover:text-red-600"
          >
            <X className="w-3.5 h-3.5" /> 取消
          </button>
        )}
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accent-50 flex items-center justify-center text-accent-600">
          <FlaskConical className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">创建新分析任务</h3>
          <p className="text-sm text-slate-500">上传测序数据并配置分析参数</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h4 className="font-semibold text-slate-800 flex items-center gap-2">
            <FileText className="w-4 h-4" /> 基本信息
          </h4>
        </div>
        <div className="card-body grid grid-cols-2 gap-5">
          <div>
            <label className="label-base">任务名称</label>
            <input
              className="input-base"
              placeholder="例如: WGS_Tumor_Sample_001"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label-base">样本编号</label>
            <input
              className="input-base font-mono"
              placeholder="例如: SAMPLE_12345"
              value={sampleName}
              onChange={(e) => setSampleName(e.target.value)}
              required
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h4 className="font-semibold text-slate-800 flex items-center gap-2">
            <Upload className="w-4 h-4" /> 测序数据上传
          </h4>
          <span className="text-xs text-slate-500">支持 FASTQ / FASTQ.GZ 格式</span>
        </div>
        <div className="card-body grid grid-cols-2 gap-5">
          <FileUploadBox
            label="Read 1 (R1) - 必需"
            isR1={true}
            file={r1File}
            progress={r1Progress}
            uploaded={r1Uploaded}
            refInput={r1InputRef}
          />
          <FileUploadBox
            label="Read 2 (R2) - 可选（双端）"
            isR1={false}
            file={r2File}
            progress={r2Progress}
            uploaded={r2Uploaded}
            refInput={r2InputRef}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h4 className="font-semibold text-slate-800 flex items-center gap-2">
            <Dna className="w-4 h-4" /> 分析参数配置
          </h4>
        </div>
        <div className="card-body space-y-6">
          <div>
            <label className="label-base">参考基因组</label>
            <div className="grid grid-cols-3 gap-3">
              {GENOMES.map((g) => (
                <button
                  type="button"
                  key={g.value}
                  onClick={() => setGenome(g.value)}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    genome === g.value
                      ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className={`font-medium ${genome === g.value ? 'text-brand-700' : 'text-slate-800'}`}>
                    {g.label}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{g.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label-base">比对算法</label>
            <div className="grid grid-cols-3 gap-3">
              {ALIGNERS.map((a) => (
                <button
                  type="button"
                  key={a.value}
                  onClick={() => setAligner(a.value)}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    aligner === a.value
                      ? 'border-accent-500 bg-accent-50/50 ring-2 ring-accent-100'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className={`font-medium ${aligner === a.value ? 'text-accent-700' : 'text-slate-800'}`}>
                    {a.label}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{a.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
          取消
        </button>
        <button
          type="submit"
          disabled={!r1Uploaded || !name || !sampleName || submitting}
          className="btn-primary"
        >
          {submitting ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> 提交中...</>
          ) : (
            <>提交分析任务</>
          )}
        </button>
      </div>
    </form>
  );
}
