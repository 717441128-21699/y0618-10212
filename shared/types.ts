export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';
export type ReferenceGenome = 'hg19' | 'hg38' | 'mm10';
export type Aligner = 'bwa' | 'star' | 'hisat2';
export type VariantType = 'SNP' | 'INS' | 'DEL';
export type ImpactLevel = 'HIGH' | 'MODERATE' | 'LOW' | 'MODIFIER';
export type Genotype = '0/1' | '1/1' | '0/0';

export interface AlignmentStats {
  totalReads: number;
  mappedReads: number;
  unmappedReads: number;
  uniquelyMapped: number;
  multiMapped: number;
  mappingRate: number;
  meanCoverage: number;
  medianCoverage: number;
  coverageAtLeast1x: number;
  coverageAtLeast10x: number;
  coverageAtLeast30x: number;
  qualityDistribution: number[];
  coverageDistribution: number[];
}

export interface ClinVarAnnotation {
  clinicalSignificance: string;
  reviewStatus: string;
  variationId: string;
}

export interface GnomADAnnotation {
  afOverall: number;
  afAfr: number;
  afAmr: number;
  afEas: number;
  afNfe: number;
}

export interface PredictionsAnnotation {
  sift: string;
  polyphen: string;
  mutationTaster: string;
}

export interface AnalysisTask {
  id: string;
  name: string;
  status: TaskStatus;
  progress: number;
  referenceGenome: ReferenceGenome;
  aligner: Aligner;
  createdAt: string;
  updatedAt: string;
  sampleName: string;
  files: {
    r1: string;
    r2?: string;
  };
  stats?: AlignmentStats;
}

export interface Variant {
  id: string;
  taskId: string;
  chromosome: string;
  position: number;
  ref: string;
  alt: string;
  variantType: VariantType;
  gene: string;
  consequence: string;
  impact: ImpactLevel;
  alleleFrequency: number;
  genotype: Genotype;
  quality: number;
  depth: number;
  clinvar?: ClinVarAnnotation;
  gnomad?: GnomADAnnotation;
  predictions?: PredictionsAnnotation;
}

export interface BrowserRead {
  id: string;
  start: number;
  end: number;
  strand: '+' | '-';
  sequence: string;
  qualities: number[];
  mismatches: Array<{ pos: number; base: string }>;
}

export interface BrowserData {
  chromosome: string;
  start: number;
  end: number;
  referenceSequence: string;
  variants: Array<{ position: number; ref: string; alt: string; type: VariantType }>;
  reads: BrowserRead[];
  exons: Array<{ start: number; end: number }>;
}

export interface VariantFilters {
  gene?: string;
  variantType?: VariantType[];
  impact?: ImpactLevel[];
  minAf?: number;
  maxAf?: number;
  chromosome?: string;
  search?: string;
}
