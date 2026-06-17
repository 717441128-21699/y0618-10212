import type { AnalysisTask, Variant, BrowserData, VariantFilters } from '../../shared/types.js';

const API_BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

export const api = {
  listTasks(): Promise<(AnalysisTask & { variantCount: number })[]> {
    return request('/tasks');
  },

  getTask(id: string): Promise<AnalysisTask & { variantCount: number }> {
    return request(`/tasks/${id}`);
  },

  createTask(data: {
    name: string; referenceGenome: string; aligner: string; sampleName: string; r1File: string; r2File?: string }): Promise<AnalysisTask> {
    return request('/tasks', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  uploadFile(file: File, onProgress?: (pct: number) => void): Promise<{ filename: string; originalName: string; size: number }> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/upload`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(new Error('Upload failed'));
        }
      };
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.send(formData);
    });
  },

  listVariants(taskId: string, filters?: VariantFilters): Promise<Variant[]> {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.gene) params.set('gene', filters.gene);
      if (filters.variantType?.length) params.set('variantType', filters.variantType.join(','));
      if (filters.impact?.length) params.set('impact', filters.impact.join(','));
      if (filters.minAf !== undefined) params.set('minAf', String(filters.minAf));
      if (filters.maxAf !== undefined) params.set('maxAf', String(filters.maxAf));
      if (filters.chromosome) params.set('chromosome', filters.chromosome);
      if (filters.search) params.set('search', filters.search);
    }
    const qs = params.toString();
    return request(`/tasks/${taskId}/variants${qs ? `?${qs}` : ''}`);
  },

  getVariant(taskId: string, variantId: string): Promise<Variant> {
    return request(`/tasks/${taskId}/variants/${variantId}`);
  },

  getBrowserData(taskId: string, chr: string, pos: number): Promise<BrowserData> {
    return request(`/tasks/${taskId}/browser?chr=${encodeURIComponent(chr)}&pos=${pos}`);
  },

  exportVariants(taskId: string, format: 'vcf' | 'xlsx') {
    window.location.href = `${API_BASE}/tasks/${taskId}/export?format=${format}`;
  },

  seedDemo() {
    return request('/seed-demo', { method: 'POST' });
  }
};
