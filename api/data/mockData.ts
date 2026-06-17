import { nanoid } from 'nanoid';
import type { AnalysisTask, Variant, AlignmentStats, BrowserData, BrowserRead } from '../../shared/types.js';

const GENES = ['BRCA1', 'BRCA2', 'TP53', 'EGFR', 'KRAS', 'PIK3CA', 'PTEN', 'ATM', 'CHEK2', 'PALB2', 'CDH1', 'STK11', 'MLH1', 'MSH2', 'APC'];
const CONSEQUENCES = [
  'missense_variant', 'synonymous_variant', 'frameshift_variant',
  'stop_gained', 'splice_acceptor_variant', 'splice_donor_variant',
  'intron_variant', '3_prime_UTR_variant', '5_prime_UTR_variant', 'upstream_gene_variant'
];
const CHROMOSOMES = ['chr1', 'chr2', 'chr3', 'chr7', 'chr11', 'chr13', 'chr17', 'chr19', 'chrX'];
const BASES = ['A', 'T', 'C', 'G'];
const CLINVAR_SIGS = ['Pathogenic', 'Likely pathogenic', 'Uncertain significance', 'Likely benign', 'Benign'];
const SIFT_PRED = ['deleterious', 'tolerated'];
const POLYPHEN_PRED = ['probably damaging', 'possibly damaging', 'benign'];
const MUTATIONTASTER_PRED = ['disease_causing', 'polymorphism'];

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateQualityDistribution(): number[] {
  const dist: number[] = [];
  for (let i = 0; i < 150; i++) {
    const baseQuality = 30 - Math.max(0, (i - 50) * 0.15) - Math.random() * 5;
    dist.push(Math.max(10, Math.min(42, Math.round(baseQuality))));
  }
  return dist;
}

function generateCoverageDistribution(): number[] {
  const dist: number[] = [];
  for (let i = 0; i < 100; i++) {
    const peak = 35;
    const value = Math.round(1000 * Math.exp(-Math.pow((i - peak) / 20, 2)));
    dist.push(Math.max(0, value + Math.floor(Math.random() * 100)));
  }
  return dist;
}

export function generateMockStats(): AlignmentStats {
  const totalReads = 45000000 + Math.floor(Math.random() * 15000000);
  const mappedRate = 0.95 + Math.random() * 0.04;
  const mappedReads = Math.floor(totalReads * mappedRate);
  return {
    totalReads,
    mappedReads,
    unmappedReads: totalReads - mappedReads,
    uniquelyMapped: Math.floor(mappedReads * (0.88 + Math.random() * 0.08)),
    multiMapped: Math.floor(mappedReads * (0.04 + Math.random() * 0.05)),
    mappingRate: mappedRate,
    meanCoverage: 28 + Math.random() * 22,
    medianCoverage: 25 + Math.floor(Math.random() * 15),
    coverageAtLeast1x: 0.97 + Math.random() * 0.025,
    coverageAtLeast10x: 0.89 + Math.random() * 0.06,
    coverageAtLeast30x: 0.68 + Math.random() * 0.12,
    qualityDistribution: generateQualityDistribution(),
    coverageDistribution: generateCoverageDistribution()
  };
}

export function generateMockVariants(taskId: string, count: number = 48): Variant[] {
  const variants: Variant[] = [];
  const usedPositions = new Set<string>();

  for (let i = 0; i < count; i++) {
    let chr = randomChoice(CHROMOSOMES);
    let pos: number;
    let key: string;
    do {
      pos = 1000000 + Math.floor(Math.random() * 100000000);
      key = `${chr}-${pos}`;
    } while (usedPositions.has(key));
    usedPositions.add(key);

    const isSnp = Math.random() > 0.25;
    let ref = randomChoice(BASES);
    let alt = randomChoice(BASES.filter(b => b !== ref));
    let variantType: 'SNP' | 'INS' | 'DEL' = 'SNP';

    if (!isSnp) {
      if (Math.random() > 0.5) {
        variantType = 'INS';
        alt = BASES[Math.floor(Math.random() * 4)] + randomChoice(BASES) + (Math.random() > 0.5 ? randomChoice(BASES) : '');
      } else {
        variantType = 'DEL';
        ref = BASES[Math.floor(Math.random() * 4)] + randomChoice(BASES) + (Math.random() > 0.5 ? randomChoice(BASES) : '');
        alt = ref.charAt(0);
      }
    }

    const consequence = randomChoice(CONSEQUENCES);
    let impact: 'HIGH' | 'MODERATE' | 'LOW' | 'MODIFIER' = 'MODERATE';
    if (['frameshift_variant', 'stop_gained', 'splice_acceptor_variant', 'splice_donor_variant'].includes(consequence)) {
      impact = 'HIGH';
    } else if (['missense_variant', 'inframe_insertion', 'inframe_deletion'].includes(consequence)) {
      impact = 'MODERATE';
    } else if (['synonymous_variant'].includes(consequence)) {
      impact = 'LOW';
    } else {
      impact = 'MODIFIER';
    }

    const genotype = Math.random() > 0.65 ? '0/1' : (Math.random() > 0.5 ? '1/1' : '0/1');
    const af = impact === 'HIGH' ? Math.random() * 0.02 : Math.random() * 0.5;

    variants.push({
      id: nanoid(12),
      taskId,
      chromosome: chr,
      position: pos,
      ref,
      alt,
      variantType,
      gene: randomChoice(GENES),
      consequence,
      impact,
      alleleFrequency: Math.round(af * 10000) / 10000,
      genotype: genotype as '0/1' | '1/1' | '0/0',
      quality: Math.round((30 + Math.random() * 200) * 100) / 100,
      depth: 10 + Math.floor(Math.random() * 90),
      clinvar: Math.random() > 0.35 ? {
        clinicalSignificance: randomChoice(CLINVAR_SIGS),
        reviewStatus: randomChoice(['criteria_provided,_single_submitter', 'criteria_provided,_multiple_submitters', 'reviewed_by_expert_panel', 'practice_guideline']),
        variationId: 'VCV' + (1000000 + Math.floor(Math.random() * 9000000))
      } : undefined,
      gnomad: Math.random() > 0.3 ? {
        afOverall: impact === 'HIGH' ? Math.random() * 0.001 : Math.random() * 0.4,
        afAfr: Math.random() * 0.5,
        afAmr: Math.random() * 0.3,
        afEas: Math.random() * 0.35,
        afNfe: Math.random() * 0.4
      } : undefined,
      predictions: ['missense_variant'].includes(consequence) ? {
        sift: randomChoice(SIFT_PRED),
        polyphen: randomChoice(POLYPHEN_PRED),
        mutationTaster: randomChoice(MUTATIONTASTER_PRED)
      } : undefined
    });
  }

  return variants.sort((a, b) => {
    const chrA = parseInt(a.chromosome.replace('chr', '').replace('X', '23').replace('Y', '24')) || 0;
    const chrB = parseInt(b.chromosome.replace('chr', '').replace('X', '23').replace('Y', '24')) || 0;
    if (chrA !== chrB) return chrA - chrB;
    return a.position - b.position;
  });
}

export function generateMockTask(partial?: Partial<AnalysisTask>): AnalysisTask {
  const now = new Date().toISOString();
  return {
    id: nanoid(10),
    name: 'Sample_' + Math.floor(Math.random() * 1000),
    status: 'completed',
    progress: 100,
    referenceGenome: 'hg38',
    aligner: 'bwa',
    createdAt: now,
    updatedAt: now,
    sampleName: 'SAMPLE_' + (10000 + Math.floor(Math.random() * 90000)),
    files: {
      r1: 'sample_S1_L001_R1.fastq.gz',
      r2: 'sample_S1_L001_R2.fastq.gz'
    },
    stats: generateMockStats(),
    ...partial
  };
}

export function generateBrowserData(chromosome: string, centerPos: number, windowSize: number = 200): BrowserData {
  const start = centerPos - Math.floor(windowSize / 2);
  const end = centerPos + Math.floor(windowSize / 2);
  const refSeq = Array.from({ length: windowSize }, () => randomChoice(BASES)).join('');

  const reads: BrowserRead[] = [];
  const readCount = 25 + Math.floor(Math.random() * 20);
  const readLength = 70 + Math.floor(Math.random() * 30);

  for (let i = 0; i < readCount; i++) {
    const rStart = start + Math.floor(Math.random() * (windowSize - readLength));
    const rEnd = rStart + readLength;
    const mismatches: Array<{ pos: number; base: string }> = [];
    const numMismatches = Math.floor(Math.random() * 3);
    for (let j = 0; j < numMismatches; j++) {
      const mmPos = rStart + Math.floor(Math.random() * readLength);
      mismatches.push({ pos: mmPos, base: randomChoice(BASES) });
    }
    reads.push({
      id: 'read_' + i,
      start: rStart,
      end: rEnd,
      strand: Math.random() > 0.5 ? '+' : '-',
      sequence: Array.from({ length: readLength }, () => randomChoice(BASES)).join(''),
      qualities: Array.from({ length: readLength }, () => 20 + Math.floor(Math.random() * 20)),
      mismatches
    });
  }

  reads.sort((a, b) => a.start - b.start);

  return {
    chromosome,
    start,
    end,
    referenceSequence: refSeq,
    variants: [
      { position: centerPos, ref: refSeq.charAt(Math.floor(windowSize / 2)), alt: randomChoice(BASES.filter(b => b !== refSeq.charAt(Math.floor(windowSize / 2)))), type: 'SNP' }
    ],
    reads,
    exons: [
      { start: start - 50, end: start + 30 },
      { start: start + 60, end: end - 40 }
    ]
  };
}
