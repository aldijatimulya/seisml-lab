import { useEffect, useState } from 'react'
import { labs, modules } from '../content'
import { countDatasets, listExperiments, listProgress, type Experiment, type Progress } from '../lib/store'

export default function Dashboard() {
  const [ex, setEx] = useState<Experiment[]>([])
  const [pr, setPr] = useState<Progress[]>([])
  const [ds, setDs] = useState<number | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    Promise.all([listExperiments(), listProgress(), countDatasets()]).then(([a, b, c]) => { setEx(a); setPr(b); setDs(c) }).catch((e) => setErr(e.message))
  }, [])
  const done = pr.filter((p) => p.done).length
  const next = modules.find(([m]) => !pr.some((p) => p.module_id === m && p.done))
  const stat = (label: string, v: string | number) => <div className="card"><div className="text-xs text-slate-500">{label}</div><div className="text-2xl font-semibold">{v}</div></div>
  return (
    <div className="space-y-4 max-w-4xl">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-slate-600">Belajar seismik dari teori, rumus, kode Python, sampai interpretasi. Python berjalan di browser Anda.</p>
      {err && <p className="text-red-700 text-sm">{err}</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stat('Modul selesai', `${done}/${modules.length}`)}
        {stat('Eksperimen tersimpan', ex.length)}
        {stat('Dataset di cloud', ds ?? '—')}
        {stat('Lab tersedia', labs.length)}
      </div>
      <div className="h-2 rounded bg-slate-200"><div className="h-2 rounded bg-teal-600" style={{ width: `${(done / modules.length) * 100}%` }} /></div>
      {next && <div className="card">Rekomendasi berikutnya: <a className="text-teal-700 underline" href={`#/belajar/${next[0]}`}>{next[1]}</a></div>}
      <div className="card">
        <h2 className="font-semibold mb-2">Aktivitas terakhir</h2>
        {ex.length === 0 && <p className="text-sm text-slate-500">Belum ada eksperimen. Jalankan sebuah lab lalu tekan “Simpan eksperimen”.</p>}
        {ex.slice(0, 8).map((e) => (
          <details key={e.id} className="border-t py-1 text-sm">
            <summary><a className="text-teal-700" href={`#/lab/${e.lab_id}`}>{labs.find((l) => l.id === e.lab_id)?.title ?? e.lab_id}</a> · {new Date(e.created_at!).toLocaleString('id-ID')} {e.note && `· ${e.note}`}</summary>
            <pre className="overflow-x-auto text-xs bg-slate-100 p-2 rounded">{JSON.stringify({ parameter: e.params, metrik: e.metrics }, null, 1)}</pre>
          </details>
        ))}
      </div>
    </div>
  )
}
