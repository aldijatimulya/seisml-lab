import { Banner } from '../lib/Bingkai'
import { CloudUpload, Download, FileDown, Loader, Play, Printer, RotateCcw, Save, Square } from 'lucide-react'
import { iconFor } from '../lib/icons'
import { useState } from 'react'
import { takeDropped } from '../lib/drop'
import { labCode, labTheory, labs, type Param } from '../content'
import Plot from '../lib/Plot'
import Theory from '../lib/Theory'
import { runPython, stopPython } from '../lib/runner'
import { saveExperiment, supabase, uploadDataset } from '../lib/store'

type Result = { metrics: Record<string, any>; plots: any[]; notes: string[]; table: { columns: string[]; rows: any[][] } | null }

function download(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

const cover: Record<string, string> = { data: 'kabel-geophone', 'picking-nyata': 'pasang-geophone', refraksi: 'armada', gelombang: 'vibroseis', seismologi: 'hosgri', refleksi: 'konvoi', migrasi: 'evolusi-citra', tomografi: 'evolusi-citra', sinyal: 'kabel-geophone' }

export default function LabPage({ id }: { id: string }) {
  const lab = labs.find((l) => l.id === id)
  const defaults = () => Object.fromEntries((lab?.params ?? []).filter((p) => p.type !== 'file').map((p) => [p.key, p.default]))
  const [params, setParams] = useState<Record<string, any>>(defaults)
  const [code, setCode] = useState(labCode(id))
  const [file, setFile] = useState<File | null>(() => (id === 'data' ? takeDropped() : null))
  const [res, setRes] = useState<{ r: Result; used: any; code: string } | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  if (!lab) return <p>Lab tidak ditemukan.</p>

  async function run() {
    setBusy(true); setError(''); setMsg('')
    const used = { ...params }
    try {
      const f = file ? { name: file.name, buffer: await file.arrayBuffer() } : undefined
      if (lab!.assets) setStatus('Mengunduh data asli…')
      const assets = await Promise.all((lab!.assets ?? []).map(async (name) => {
        const res = await fetch(new URL(`data/${name}`, document.baseURI))
        if (!res.ok) throw new Error(`Gagal mengunduh data ${name} (${res.status})`)
        return { name, buffer: await res.arrayBuffer() }
      }))
      const r = await runPython({ code, params: { ...used }, packages: lab!.packages, file: f, assets }, setStatus)
      setRes({ r, used: file ? { ...used, file: file.name } : used, code })
    } catch (e: any) { setError(e.message); setRes(null) }
    setBusy(false); setStatus('')
  }

  const control = (p: Param) => {
    const set = (v: any) => setParams({ ...params, [p.key]: v })
    if (p.type === 'file') return <>{file && <span className="block text-brand">Terpilih: {file.name}</span>}<input type="file" accept=".sgy,.segy,.mseed,.miniseed,.msd,.csv,.txt" className="input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></>
    if (p.type === 'select') return <select className="input" value={params[p.key]} onChange={(e) => set(p.options!.find((o) => String(o[0]) === e.target.value)![0])}>{p.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    if (p.type === 'textarea') return <textarea className="input h-20 font-mono" value={params[p.key]} onChange={(e) => set(e.target.value)} />
    return (
      <div className="flex gap-2 items-center">
        <input type="range" className="flex-1 min-w-0" min={p.min} max={p.max} step={p.step} value={params[p.key]} onChange={(e) => set(+e.target.value)} />
        <input type="number" className="input !w-20" min={p.min} max={p.max} step={p.step} value={params[p.key]} onChange={(e) => set(e.target.value === '' ? p.default : +e.target.value)} />
      </div>
    )
  }

  const r = res?.r
  const report = () => [`# ${lab!.title}`, `Waktu: ${new Date().toISOString()}`, '## Parameter', ...Object.entries(res!.used).map(([k, v]) => `- ${k}: ${v}`),
    '## Metrik', ...Object.entries(r!.metrics).map(([k, v]) => `- ${k}: ${v}`), '## Analisis', ...r!.notes.map((n) => `- ${n}`), ...(note ? ['## Catatan saya', note] : []),
    '## Teori', labTheory(id), '## Kode', '```python', res!.code, '```'].join('\n')
  const csv = () => [r!.table!.columns, ...r!.table!.rows].map((row) => row.map((v) => v ?? '').join(',')).join('\n')

  const Icon = iconFor(`#/lab/${id}`)
  return (
    <div className="space-y-4">
      <Banner img={cover[id] ?? 'atribut'} icon={<Icon size={28} />} title={lab.title}>{lab.desc}</Banner>
      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] items-start">
        <div className="card space-y-3 no-print">
          {lab.params.map((p) => <label key={p.key} className="block text-sm"><span className="text-body">{p.label}</span>{control(p)}</label>)}
          <div className="flex gap-2 flex-wrap">
            <button className="btn" disabled={busy} onClick={run}>{busy ? <Loader size={15} className="animate-spin" /> : <Play size={15} />}{busy ? 'Berjalan…' : 'Jalankan'}</button>
            {busy && <button className="btn2" onClick={stopPython}><Square size={14} />Hentikan</button>}
            <button className="btn2" onClick={() => { setParams(defaults()); setCode(labCode(id)) }}><RotateCcw size={15} />Reset</button>
          </div>
          {file && supabase && <button className="btn2" onClick={() => uploadDataset(file).then(() => setMsg('File tersimpan di Supabase.')).catch((e) => setMsg(e.message))}><CloudUpload size={15} />Simpan file ke cloud</button>}
          {status && <p className="text-sm text-brand">{status}</p>}
          {msg && <p className="text-sm">{msg}</p>}
        </div>
        <div className="space-y-4 min-w-0">
          {error && <pre className="card text-seisred text-sm whitespace-pre-wrap">{error}</pre>}
          {!r && !error && <div className="card text-muted">Atur parameter lalu tekan Jalankan. Teori dan rumus setiap langkah ada di bawah.</div>}
          {r && <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2" data-testid="metrics">
              {Object.entries(r.metrics).map(([k, v]) => <div key={k} className="card !p-2"><div className="text-xs text-muted">{k}</div><div className="font-semibold break-words">{v ?? '—'}</div></div>)}
            </div>
            <div className="card !border-brand"><h2 className="font-semibold">Analisis hasil</h2><ul className="list-disc pl-5 text-sm">{r.notes.map((n, i) => <li key={i}>{n}</li>)}</ul></div>
            {r.plots.map((f, i) => <div key={i} className="card"><Plot fig={f} /></div>)}
            {r.table && <details className="card" open={r.table.rows.length <= 10}><summary className="font-semibold">Tabel ({r.table.rows.length} baris, tampil maks. 30)</summary>
              <div className="overflow-x-auto"><table className="text-sm"><thead><tr>{r.table.columns.map((c) => <th key={c} className="px-2 text-left">{c}</th>)}</tr></thead>
                <tbody>{r.table.rows.slice(0, 30).map((row, i) => <tr key={i}>{row.map((v, k) => <td key={k} className="px-2">{v ?? '—'}</td>)}</tr>)}</tbody></table></div></details>}
            <div className="card flex flex-wrap gap-2 items-center no-print">
              <input className="input !w-56" placeholder="Catatan interpretasi saya" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn" onClick={() => saveExperiment({ lab_id: id, params: res!.used, metrics: r.metrics, code: res!.code, note }).then(setMsg).catch((e) => setMsg(e.message))}><Save size={15} />Simpan eksperimen</button>
              <button className="btn2" onClick={() => download(`${id}-laporan.md`, report())}><FileDown size={15} />Unduh laporan</button>
              {r.table && <button className="btn2" onClick={() => download(`${id}.csv`, csv())}><Download size={15} />Unduh CSV</button>}
              <button className="btn2" onClick={() => print()}><Printer size={15} />Cetak / PDF</button>
              <span className="text-sm">{msg}</span>
            </div>
          </>}
        </div>
      </div>
      <div className="card"><h2 className="font-bold text-lg">Teori, rumus, dan cara analisis</h2><Theory text={labTheory(id)} /></div>
      <details className="card no-print"><summary className="font-semibold">Kode Python (bisa diedit, lalu Jalankan)</summary>
        <textarea spellCheck={false} className="input mt-2 h-[28rem] font-mono text-xs whitespace-pre" value={code} onChange={(e) => setCode(e.target.value)} />
      </details>
    </div>
  )
}
