import type { AnalysisTask, Variant, AlignmentStats } from '../../shared/types.js';
import { generateMockTask, generateMockVariants, generateMockStats } from '../data/mockData.js';
import { nanoid } from 'nanoid';

interface TaskRecord extends AnalysisTask {
  variantCount?: number;
}

const tasks: Map<string, TaskRecord> = new Map();
const variants: Map<string, Variant[]> = new Map();

export function initDatabase() {
  // noop for in-memory store
}

export { tasks, variants };

function nowISO() {
  return new Date().toISOString();
}

export class TaskRepository {
  list(): (TaskRecord)[] {
    return Array.from(tasks.values())
      .map(t => ({ ...t, variantCount: variants.get(t.id)?.length || 0 }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getById(id: string): (TaskRecord) | null {
    const t = tasks.get(id);
    if (!t) return null;
    return { ...t, variantCount: variants.get(id)?.length || 0 };
  }

  create(data: {
    name: string;
    referenceGenome: string;
    aligner: string;
    sampleName: string;
    r1File: string;
    r2File?: string;
  }): TaskRecord {
    const id = nanoid(10);
    const now = nowISO();
    const task: TaskRecord = {
      id,
      name: data.name,
      status: 'pending',
      progress: 0,
      referenceGenome: data.referenceGenome as any,
      aligner: data.aligner as any,
      sampleName: data.sampleName,
      files: { r1: data.r1File, r2: data.r2File },
      createdAt: now,
      updatedAt: now,
      variantCount: 0
    };
    tasks.set(id, task);
    variants.set(id, []);
    return task;
  }

  update(id: string, data: Partial<Pick<AnalysisTask, 'status' | 'progress' | 'stats'>>) {
    const existing = tasks.get(id);
    if (!existing) return null;
    const updated: TaskRecord = {
      ...existing,
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.progress !== undefined ? { progress: data.progress } : {}),
      ...(data.stats !== undefined ? { stats: data.stats } : {}),
      updatedAt: nowISO()
    };
    tasks.set(id, updated);
    return { ...updated, variantCount: variants.get(id)?.length || 0 };
  }
}

export class VariantRepository {
  listByTaskId(taskId: string, filters?: {
    gene?: string;
    variantType?: string[];
    impact?: string[];
    minAf?: number;
    maxAf?: number;
    chromosome?: string;
    search?: string;
  }): Variant[] {
    const list = variants.get(taskId) || [];
    return list.filter(v => {
      if (filters?.gene && v.gene !== filters.gene) return false;
      if (filters?.variantType?.length && !filters.variantType.includes(v.variantType)) return false;
      if (filters?.impact?.length && !filters.impact.includes(v.impact)) return false;
      if (filters?.minAf !== undefined && v.alleleFrequency < filters.minAf) return false;
      if (filters?.maxAf !== undefined && v.alleleFrequency > filters.maxAf) return false;
      if (filters?.chromosome && v.chromosome !== filters.chromosome) return false;
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        if (!v.gene?.toLowerCase().includes(q) && !v.chromosome.toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      const ca = parseInt(a.chromosome.replace('chr', '').replace('X', '23').replace('Y', '24')) || 0;
      const cb = parseInt(b.chromosome.replace('chr', '').replace('X', '23').replace('Y', '24')) || 0;
      if (ca !== cb) return ca - cb;
      return a.position - b.position;
    });
  }

  getById(id: string): Variant | null {
    for (const list of variants.values()) {
      const found = list.find(v => v.id === id);
      if (found) return found;
    }
    return null;
  }

  bulkInsert(vs: Variant[]) {
    for (const v of vs) {
      const list = variants.get(v.taskId) || [];
      list.push(v);
      variants.set(v.taskId, list);
    }
  }

  countByTaskId(taskId: string): number {
    return variants.get(taskId)?.length || 0;
  }
}

export const taskRepository = new TaskRepository();
export const variantRepository = new VariantRepository();

export function seedDemoData() {
  if (tasks.size > 0) return;

  const demos = [
    { name: 'WGS_Tumor_Sample_001', aligner: 'bwa' as const, genome: 'hg38' as const },
    { name: 'Panel_BRCA_Sample_042', aligner: 'bwa' as const, genome: 'hg38' as const },
    { name: 'RNAseq_Expression_008', aligner: 'star' as const, genome: 'hg38' as const },
  ];

  for (const d of demos) {
    const stats = generateMockStats();
    const id = nanoid(10);
    const now = nowISO();
    const task: TaskRecord = {
      id,
      name: d.name,
      status: 'completed',
      progress: 100,
      referenceGenome: d.genome,
      aligner: d.aligner,
      sampleName: 'SAMPLE_' + (10000 + Math.floor(Math.random() * 90000)),
      files: {
        r1: 'sample_S1_L001_R1.fastq.gz',
        r2: 'sample_S1_L001_R2.fastq.gz'
      },
      createdAt: now,
      updatedAt: now,
      stats,
      variantCount: 0
    };
    tasks.set(id, task);
    const vs = generateMockVariants(id, 55);
    variants.set(id, vs);
    task.variantCount = vs.length;
  }
}
