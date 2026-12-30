/** Satu ikon untuk tiap perintah, dipakai di menu, dashboard, dan judul halaman. */
import { Activity, AudioWaveform, BookOpen, BrainCircuit, Calculator, CornerDownRight, Crosshair, FileText, FoldVertical, FolderOpen, Gauge, Globe, Grid3x3, HardDrive, History, Layers, LibraryBig, ListFilter, Map, MoveUpRight, Network, PencilRuler, Radar, RadioTower, ScanSearch, Shapes, Sigma, Split, Tags, Target, TrendingUp, Undo2, UserRound, Waves, Waypoints, Mountain, Ship, ScanLine, type LucideIcon } from 'lucide-react'

export const stepIcon: Record<string, LucideIcon> = { akuisisi: RadioTower, mentah: AudioWaveform, proses: ListFilter, picking: Crosshair, tomografi: ScanSearch, kecepatan: Gauge, nmo: FoldVertical, stack: Layers, migrasi: MoveUpRight, interpretasi: PencilRuler }
export const moduleIcon: Record<string, LucideIcon> = { m1: Waves, m2: HardDrive, m3: Sigma, m4: Map, m5: Calculator, m6: BrainCircuit, m7: Network, m8: FileText }
export const labIcon: Record<string, LucideIcon> = { sinyal: Activity, dekonvolusi: Split, data: FolderOpen, 'picking-nyata': Target, refraksi: CornerDownRight, refleksi: Undo2, migrasi: MoveUpRight, tomografi: Grid3x3, seismologi: Globe, 'ml-regresi': TrendingUp, 'ml-klasifikasi': Tags, 'ml-clustering': Shapes, 'cnn-picking': BrainCircuit, gelombang: Radar }

export function iconFor(href: string): LucideIcon {
  const [, page, id] = href.split('/')
  if (page === 'belajar') return moduleIcon[id] ?? BookOpen
  if (page === 'alur') return stepIcon[id] ?? Waves
  if (page === 'lab') return labIcon[id] ?? Activity
  if (page === 'galeri') return ({ prinsip: Waypoints, darat: Mountain, laut: Ship, citra: ScanLine } as Record<string, LucideIcon>)[id]
  return page === 'riwayat' ? History : page === 'referensi' ? LibraryBig : UserRound
}
