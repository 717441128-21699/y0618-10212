import express from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import * as XLSX from 'xlsx';
import { taskRepository, variantRepository, seedDemoData } from '../db/repositories.js';
import { generateMockVariants, generateMockStats, generateBrowserData } from '../data/mockData.js';
import type { Variant, VariantFilters } from '../../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const uploadDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 * 1024 }
});

router.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

router.get('/tasks', (req: Request, res: Response) => {
  const tasks = taskRepository.list();
  const withCounts = tasks.map(t => ({
    ...t,
    variantCount: variantRepository.countByTaskId(t.id)
  }));
  res.json(withCounts);
});

router.get('/tasks/:id', (req: Request, res: Response) => {
  const task = taskRepository.getById(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  const variantCount = variantRepository.countByTaskId(task.id);
  res.json({ ...task, variantCount });
});

router.post('/tasks', (req: Request, res: Response) => {
  const { name, referenceGenome, aligner, sampleName, r1File, r2File } = req.body;

  if (!name || !referenceGenome || !aligner || !sampleName || !r1File) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  const task = taskRepository.create({ name, referenceGenome, aligner, sampleName, r1File, r2File });

  setTimeout(() => {
    taskRepository.update(task.id, { status: 'running', progress: 25 });
  }, 500);
  setTimeout(() => {
    taskRepository.update(task.id, { progress: 60 });
  }, 2000);
  setTimeout(() => {
    const stats = generateMockStats();
    taskRepository.update(task.id, { progress: 85, stats });
  }, 4000);
  setTimeout(() => {
    const variants = generateMockVariants(task.id, 48);
    variantRepository.bulkInsert(variants);
    taskRepository.update(task.id, { status: 'completed', progress: 100 });
  }, 6000);

  res.status(201).json(task);
});

router.post('/upload', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  res.json({
    filename: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
    path: req.file.path
  });
});

router.get('/tasks/:id/variants', (req: Request, res: Response) => {
  const { id } = req.params;
  const filters: VariantFilters = {};

  if (req.query.gene) filters.gene = req.query.gene as string;
  if (req.query.variantType) filters.variantType = (req.query.variantType as string).split(',') as any;
  if (req.query.impact) filters.impact = (req.query.impact as string).split(',') as any;
  if (req.query.minAf) filters.minAf = parseFloat(req.query.minAf as string);
  if (req.query.maxAf) filters.maxAf = parseFloat(req.query.maxAf as string);
  if (req.query.chromosome) filters.chromosome = req.query.chromosome as string;
  if (req.query.search) filters.search = req.query.search as string;

  const variants = variantRepository.listByTaskId(id, filters);
  res.json(variants);
});

router.get('/tasks/:id/variants/:variantId', (req: Request, res: Response) => {
  const variant = variantRepository.getById(req.params.variantId);
  if (!variant) {
    res.status(404).json({ error: 'Variant not found' });
    return;
  }
  res.json(variant);
});

router.get('/tasks/:id/browser', (req: Request, res: Response) => {
  const { chr, pos } = req.query;
  if (!chr || !pos) {
    res.status(400).json({ error: 'Missing chr or pos' });
    return;
  }
  const data = generateBrowserData(chr as string, parseInt(pos as string));
  res.json(data);
});

router.get('/tasks/:id/export', (req: Request, res: Response) => {
  const { format } = req.query;
  const task = taskRepository.getById(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  const variants = variantRepository.listByTaskId(req.params.id);

  if (format === 'vcf') {
    const lines: string[] = [
      '##fileformat=VCFv4.2',
      `##fileDate=${new Date().toISOString().split('T')[0]}`,
      `##reference=${task.referenceGenome}`,
      `##source=GenomeAnalysisPlatform`,
      '##INFO=<ID=AF,Number=A,Type=Float,Description="Allele Frequency">',
      '##INFO=<ID=ANN,Number=1,Type=String,Description="Annotation">',
      '##FORMAT=<ID=GT,Number=1,Type=String,Description="Genotype">',
      '##FORMAT=<ID=DP,Number=1,Type=Integer,Description="Read Depth">',
      '##FORMAT=<ID=GQ,Number=1,Type=Float,Description="Genotype Quality">',
      '#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tSAMPLE'
    ];

    for (const v of variants) {
      const info = `AF=${v.alleleFrequency.toFixed(4)};ANN=${v.gene}|${v.consequence}|${v.impact}`;
      const fmt = `${v.genotype}:${v.depth}:${v.quality.toFixed(1)}`;
      lines.push(`${v.chromosome}\t${v.position}\t.\t${v.ref}\t${v.alt}\t${v.quality.toFixed(1)}\tPASS\t${info}\tGT:DP:GQ\t${fmt}`);
    }

    res.setHeader('Content-Type', 'text/vcf');
    res.setHeader('Content-Disposition', `attachment; filename="${task.name}.vcf"`);
    res.send(lines.join('\n'));
  } else {
    const rows = variants.map(v => ({
      Chromosome: v.chromosome,
      Position: v.position,
      REF: v.ref,
      ALT: v.alt,
      Type: v.variantType,
      Gene: v.gene,
      Consequence: v.consequence,
      Impact: v.impact,
      'Allele Frequency': v.alleleFrequency,
      Genotype: v.genotype,
      Quality: v.quality,
      Depth: v.depth,
      'ClinVar Significance': v.clinvar?.clinicalSignificance || '',
      'gnomAD AF': v.gnomad?.afOverall ? v.gnomad.afOverall.toFixed(6) : '',
      SIFT: v.predictions?.sift || '',
      PolyPhen: v.predictions?.polyphen || ''
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Variants');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${task.name}.xlsx"`);
    res.send(buffer);
  }
});

router.post('/seed-demo', (req: Request, res: Response) => {
  seedDemoData();
  res.json({ status: 'seeded' });
});

export default router;
