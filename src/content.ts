import labsJson from './labs.json'
import quiz from './theory/quiz.json'
const mod = import.meta.glob('./theory/modules/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const lab = import.meta.glob('./theory/labs/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const code = import.meta.glob('./py/*.py', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export type Param = { key: string; label: string; type: string; default?: any; min?: number; max?: number; step?: number; options?: [any, string][] }
export type Lab = { id: string; group: string; module: string; title: string; desc: string; params: Param[]; packages: string[]; assets?: string[] }
export const labs = labsJson as unknown as Lab[]
export const labTheory = (id: string) => lab[`./theory/labs/${id}.md`] ?? ''
export const labCode = (id: string) => code[`./py/${id === 'data' ? 'data_lab' : id.replace('-', '_')}.py`] ?? ''
export const moduleTheory = (id: string) => mod[`./theory/modules/${id}.md`] ?? ''
export const quizzes = quiz as unknown as Record<string, [string, string[], number, string][]>
export const modules = [
  ['m1', 'Fundamental Gelombang Seismik'], ['m2', 'Akuisisi & Format Data'], ['m3', 'Pemrosesan Sinyal Digital'], ['m4', 'Interpretasi Seismik'],
  ['m5', 'Pemodelan & Inversi'], ['m6', 'Machine Learning untuk Seismologi'], ['m7', 'Deep Learning'], ['m8', 'Riset & Pelaporan Ilmiah'],
] as const
