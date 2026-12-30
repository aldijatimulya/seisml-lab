import { useEffect, useState } from 'react'
import { labs } from '../content'
import { countDatasets, listExperiments, type Experiment } from '../lib/store'

export default function History() {
  const [ex, setEx] = useState<Experiment[]>([])
  const [ds, setDs] = useState<number | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { Promise.all([listExperiments(), countDatasets()]).then(([a, c]) => { setEx(a); setDs(c) }).catch((e) => setErr(e.message)) }, [])
  return (
    <div className="max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold text-ink">Riwayat Eksperimen</h1>
      <p className="text-muted text-sm">{ex.length} eksperimen tersimpan{ds !== null && ` · ${ds} dataset di cloud`}</p>
      {err && <p className="text-seisred text-sm">{err}</p>}
      <div className="card">
        {ex.length === 0 && <p className="text-sm text-muted">Belum ada eksperimen. Jalankan sebuah lab lalu tekan “Simpan eksperimen”.</p>}
        {ex.map((e) => (
          <details key={e.id} className="border-b border-line py-2 text-sm">
            <summary><a className="text-brand" href={`#/lab/${e.lab_id}`}>{labs.find((l) => l.id === e.lab_id)?.title ?? e.lab_id}</a> · {new Date(e.created_at!).toLocaleString('id-ID')} {e.note && `· ${e.note}`}</summary>
            <pre className="overflow-x-auto text-xs bg-[#07172e] p-2 rounded mt-1">{JSON.stringify({ parameter: e.params, metrik: e.metrics }, null, 1)}</pre>
          </details>
        ))}
      </div>
    </div>
  )
}
