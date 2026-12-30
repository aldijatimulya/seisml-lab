import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader, Play, Printer, RotateCcw, Save } from 'lucide-react'
import { stepIcon } from '../lib/icons'
import { Banner, Figures } from '../lib/Bingkai'
import { byId } from '../lib/gambar'
import { spectrum } from '../lib/spectrum'
import Acquisition, { type Scene } from '../lib/Acquisition'
import Plot from '../lib/Plot'
import SeisView, { type View } from '../lib/SeisView'
import Theory from '../lib/Theory'
import { runPython, stopPython } from '../lib/runner'
import { saveExperiment } from '../lib/store'
import { teori } from '../theory/alur'

type P = Record<string, any>
type Ctl = { key: string; label: string; min?: number; max?: number; step?: number; options?: [number, string][]; text?: string }
const shot: Ctl = { key: 'shot', label: 'Posisi sumber (m)', min: 0, max: 1200, step: 20 }
const cmp: Ctl = { key: 'cmp', label: 'Posisi CMP (m)', min: 0, max: 1200, step: 5 }
const vscale: Ctl = { key: 'vscale', label: 'Skala kecepatan (%)', min: 70, max: 130, step: 5 }
const statik: Ctl = { key: 'statik', label: 'Koreksi statik', options: [[2, 'Dipakai'], [0, 'Tidak dipakai']] }
const aperture: Ctl = { key: 'aperture', label: 'Aperture migrasi (m)', min: 50, max: 500, step: 25 }

export const steps: { id: string; title: string; desc: string; ctl: Ctl[] }[] = [
  { id: 'akuisisi', title: 'Akuisisi', desc: 'Sumber, geofon, dan perekaman', ctl: [shot] },
  { id: 'mentah', title: 'Shot Gather', desc: 'Data mentah dan jenis gelombang', ctl: [shot] },
  { id: 'proses', title: 'Pra-pengolahan', desc: 'Band-pass dan filter f-k', ctl: [shot, { key: 'f1', label: 'f1 (Hz)', min: 5, max: 50, step: 1 }, { key: 'f2', label: 'f2 (Hz)', min: 40, max: 160, step: 5 }, { key: 'vrej', label: 'Tolak f-k di bawah (m/s)', min: 0, max: 1500, step: 50 }] },
  { id: 'picking', title: 'First Break', desc: 'Picking otomatis dan manual', ctl: [shot, { key: 'manual', label: "Koreksi manual: 'offset_m,waktu_ms' (atau klik gambar)", text: '' }] },
  { id: 'tomografi', title: 'Tomografi & Statik', desc: 'Model kecepatan dangkal', ctl: [{ key: 'niter', label: 'Iterasi tomografi', min: 1, max: 20, step: 1 }, { key: 'smooth', label: 'Penghalusan λ', min: 0.2, max: 4, step: 0.2 }] },
  { id: 'kecepatan', title: 'Analisis Kecepatan', desc: 'CMP gather dan semblance', ctl: [cmp, statik, { key: 'vpicks', label: "Pick manual: 't0_ms,V' (atau klik semblance)", text: '' }] },
  { id: 'nmo', title: 'Koreksi NMO', desc: 'Meratakan hiperbola', ctl: [cmp, vscale, { key: 'stretch', label: 'Mute peregangan (%)', min: 10, max: 100, step: 5 }, statik] },
  { id: 'stack', title: 'CMP Stacking', desc: 'Penampang waktu', ctl: [vscale, statik] },
  { id: 'migrasi', title: 'Migrasi', desc: 'Menempatkan reflektor', ctl: [vscale, aperture, statik] },
  { id: 'interpretasi', title: 'Interpretasi', desc: 'Horizon dan sesar', ctl: [{ key: 'seeds', label: "Titik awal horizon tambahan: 'x_m,waktu_ms'", text: '' }, { key: 'fault', label: "Titik sesar: 'x_m,waktu_ms'", text: '' }] },
]
const DEFAULT: P = { noise: 1, roll: 1, var: 1, throw: 30, seed: 1, shot: 600, cmp: 550, f1: 18, f2: 80, vrej: 700, manual: '', niter: 10, smooth: 1, statik: 2, vpicks: '', vscale: 100, stretch: 35, aperture: 250, seeds: '', fault: '' }
const MODEL: Ctl[] = [{ key: 'noise', label: 'Noise acak (×)', min: 0, max: 3, step: 0.25 }, { key: 'roll', label: 'Ground roll (×)', min: 0, max: 2, step: 0.25 }, { key: 'var', label: 'Ombak lapisan lapuk (×)', min: 0, max: 1.5, step: 0.25 }, { key: 'throw', label: 'Loncatan sesar (m)', min: 0, max: 60, step: 5 }, { key: 'seed', label: 'Seed acak', min: 1, max: 20, step: 1 }]
const CODE = 'from proses import run\n'

type Result = { metrics: P; views: View[]; plots: any[]; notes: string[]; table?: { columns: string[]; rows: any[][] }; scene?: Scene }

const cover: Record<string, string> = { akuisisi: 'konvoi', mentah: 'kabel-geophone', proses: 'vibroseis', picking: 'pasang-geophone', tomografi: 'armada', kecepatan: 'atribut', nmo: 'atribut', stack: 'hosgri', migrasi: 'evolusi-citra', interpretasi: 'evolusi-citra' }
const figures: Record<string, string[]> = { akuisisi: ['prinsip-darat', 'vibroseis', 'lintasan-laut', 'streamer-buoy'], mentah: ['refleksi-refraksi', 'skema-refleksi'], interpretasi: ['interpretasi-sesar', 'hosgri'] }

function StepTile({ id, i }: { id: string; i: number }) {
  const Icon = stepIcon[id]
  return <span className="tile mb-1" style={{ '--layer': spectrum[i] } as React.CSSProperties}><Icon size={17} /></span>
}

export default function Workflow({ id }: { id: string }) {
  const index = Math.max(0, steps.findIndex((s) => s.id === id))
  const step = steps[index]
  const [params, setParams] = useState<P>(DEFAULT)
  const [res, setRes] = useState<{ step: string; r: Result } | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [labels, setLabels] = useState(true)
  const [target, setTarget] = useState<'seeds' | 'fault'>('fault')
  const seq = useRef(0)

  async function run(p: P = params) {
    const n = ++seq.current
    setError(''); setMsg(''); setStatus('Menyiapkan…')
    try {
      const r = await runPython({ code: CODE, params: { ...p, tahap: step.id }, packages: ['numpy', 'scipy'] }, (s) => n === seq.current && setStatus(s))
      if (n === seq.current) { setRes({ step: step.id, r }); setStatus('') }
    } catch (e: any) { if (n === seq.current) { setError(e.message); setRes(null); setStatus('') } }
  }
  // tiap tahap langsung dihitung saat dibuka
  useEffect(() => { run(); return () => { seq.current++ } }, [step.id])
  useEffect(() => () => stopPython(), [])

  const set = (key: string, v: any) => setParams((p) => ({ ...p, [key]: v }))
  const append = (key: string, line: string) => { const next = { ...params, [key]: (params[key] ? params[key].trimEnd() + '\n' : '') + line }; setParams(next); run(next) }
  const pick = (v: View) => !v.clickable ? undefined : (x: number, t: number) => {
    const ms = Math.round(t * 1000)
    if (step.id === 'picking') append('manual', `${Math.round(x)},${ms}`)
    if (step.id === 'kecepatan') {
      // klik pertama memulai dari pick otomatis, sehingga event lain tidak hilang
      const base: string = params.vpicks || (res?.r.table?.rows ?? []).filter((r) => Math.abs(r[0] - ms) > 40).map((r) => `${r[0]},${r[1]}`).join('\n')
      const kept = base.split('\n').filter((l) => l && Math.abs(parseFloat(l) - ms) > 40)
      const next = { ...params, vpicks: [...kept, `${ms},${Math.round(x)}`].join('\n') }
      setParams(next); run(next)
    }
    if (step.id === 'interpretasi') append(target, `${Math.round(x)},${ms}`)
  }

  const control = (c: Ctl) => (
    <label key={c.key} className="block text-sm"><span className="text-body">{c.label}</span>
      {c.options ? <select className="input" value={params[c.key]} onChange={(e) => set(c.key, +e.target.value)}>{c.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : c.text !== undefined ? <textarea className="input h-20 font-mono" value={params[c.key]} onChange={(e) => set(c.key, e.target.value)} />
          : <span className="flex gap-2 items-center"><input type="range" className="flex-1 min-w-0" min={c.min} max={c.max} step={c.step} value={params[c.key]} onChange={(e) => set(c.key, +e.target.value)} />
            <span className="w-12 text-right tabular-nums">{params[c.key]}</span></span>}
    </label>
  )
  const r = res?.step === step.id ? res.r : null
  const Head = stepIcon[step.id]
  const go = (i: number) => { location.hash = `#/alur/${steps[i].id}` }
  const halves = r?.views.filter((v) => v.half).length

  return (
    <div className="space-y-4 max-w-[1500px]">
      <Banner img={cover[step.id]} icon={<Head size={28} />} title="Seismic Processing Laboratory">Dari akuisisi sampai interpretasi, pada satu model bawah permukaan yang sama (data hasil pemodelan).</Banner>

      <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2" aria-label="Alur pengolahan">
        {steps.map((s, i) => <li key={s.id}><a href={`#/alur/${s.id}`} aria-current={s.id === step.id ? 'step' : undefined} className={`lift block h-full rounded-xl border bg-white p-2 ${s.id === step.id ? 'border-brand bg-soft' : 'border-line hover:border-brand'}`}>
          <StepTile id={s.id} i={i} /><span className="block text-sm font-semibold text-ink leading-tight">{i + 1}. {s.title}</span><span className="hidden md:block text-[11px] text-muted">{s.desc}</span></a></li>)}
      </ol>

      <div className="grid items-start gap-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="card space-y-3 no-print">
          <h2 className="font-semibold text-ink">{index + 1}. {step.title}</h2>
          {step.ctl.map(control)}
          {step.id === 'interpretasi' && <div className="text-sm">Klik gambar untuk menambah:
            <span className="flex gap-2 mt-1">{(['fault', 'seeds'] as const).map((k) => <button key={k} className={target === k ? 'btn !px-3 !py-1' : 'btn2 !px-3 !py-1'} aria-pressed={target === k} onClick={() => setTarget(k)}>{k === 'fault' ? 'Titik sesar' : 'Horizon'}</button>)}</span></div>}
          <details><summary className="cursor-pointer text-sm text-brand">Model bawah permukaan</summary><div className="mt-2 space-y-2">{MODEL.map(control)}<p className="text-xs text-muted">Berlaku untuk semua tahap.</p></div></details>
          <div className="flex gap-2 flex-wrap">
            <button className="btn" disabled={!!status} onClick={() => run()}>{status ? <Loader size={15} className="animate-spin" /> : <Play size={15} />}{status ? 'Berjalan…' : 'Jalankan'}</button>
            <button className="btn2" onClick={() => { setParams(DEFAULT); run(DEFAULT) }}><RotateCcw size={15} />Reset</button>
          </div>
          {status && <p className="text-sm text-brand">{status}</p>}
          <div className="flex justify-between gap-2 pt-2 border-t border-line">
            <button className="btn2 !px-3" disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft size={15} />Sebelumnya</button>
            <button className="btn2 !px-3" disabled={index === steps.length - 1} onClick={() => go(index + 1)}>Lanjut<ChevronRight size={15} /></button>
          </div>
        </div>

        <div className="space-y-4 min-w-0">
          {error && <pre className="card text-seisred text-sm whitespace-pre-wrap">{error}</pre>}
          {!r && !error && <div className="card text-muted">{status || 'Tekan Jalankan.'}</div>}
          {r && <>
            {r.scene && <div className="card"><Acquisition s={r.scene} /></div>}
            {!!r.views.length && <div className="card">
              {r.views.some((v) => v.overlays?.length) && <label className="flex gap-2 text-sm mb-2"><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} />Tampilkan label dan garis interpretasi</label>}
              <div className={`grid gap-3 grid-cols-[minmax(0,1fr)] ${halves ? 'xl:grid-cols-2' : ''}`}>{r.views.map((v, i) => <SeisView key={step.id + i} v={v} labels={labels} onPick={pick(v)} />)}</div>
            </div>}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2" data-testid="metrics">
              {Object.entries(r.metrics).map(([k, v]) => <div key={k} className="card !p-2"><div className="text-xs text-muted">{k}</div><div className="font-semibold break-words">{v ?? '—'}</div></div>)}
            </div>
            <div className="card !border-brand"><h2 className="font-semibold">Analisis hasil</h2><ul className="list-disc pl-5 text-sm">{r.notes.map((n, i) => <li key={i}>{n}</li>)}</ul></div>
            {!!r.table?.rows.length && <div className="card overflow-x-auto"><table className="text-sm w-full"><thead><tr>{r.table.columns.map((c) => <th key={c} className="px-2 text-left">{c}</th>)}</tr></thead><tbody>{r.table.rows.map((row, i) => <tr key={i}>{row.map((v, k) => <td key={k} className="px-2">{v ?? '—'}</td>)}</tr>)}</tbody></table></div>}
            {r.plots.map((f, i) => <div key={i} className="card"><Plot fig={f} /></div>)}
            <div className="flex flex-wrap gap-2 items-center no-print">
              <button className="btn2" onClick={() => saveExperiment({ lab_id: 'alur-' + step.id, params, metrics: r.metrics, code: CODE, note: '' }).then(setMsg).catch((e) => setMsg(e.message))}><Save size={15} />Simpan eksperimen</button>
              <button className="btn2" onClick={() => print()}><Printer size={15} />Cetak / PDF</button><span className="text-sm">{msg}</span>
            </div>
          </>}
          <div className="card"><Theory text={teori[step.id]} /></div>
          {figures[step.id] && <div className="card"><h2 className="font-bold mb-3">Gambar pendukung</h2><Figures list={byId(...figures[step.id])} /></div>}
        </div>
      </div>
    </div>
  )
}
