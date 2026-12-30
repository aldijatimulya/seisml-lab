import { useState } from 'react'
import Theory from '../lib/Theory'
import { review } from '../theory/review'

const tabs = ['Review', 'Pengembangan', 'Catatan'] as const

export default function ReviewPanel({ id }: { id: string }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Review')
  const key = 'seisml:catatan:' + id
  const [note, setNote] = useState(() => { try { return localStorage.getItem(key) ?? '' } catch { return '' } })
  const [fail, setFail] = useState(false)
  const r = review[id]
  if (!r) return null
  const write = (v: string) => { setNote(v); try { localStorage.setItem(key, v); setFail(false) } catch { setFail(true) } }
  return (
    <section className="card">
      <div className="flex flex-wrap gap-2 mb-3">
        {tabs.map((t) => <button key={t} className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${tab === t ? 'bg-brand border-brand text-white' : 'border-line text-body'}`} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div className="[&_.prose2]:text-sm [&_.prose2_p]:my-0">
        {tab === 'Review' && <>
          <h3 className="font-semibold text-ink mb-1">Poin kunci</h3>
          <ul className="space-y-2">{r.poin.map((p) => <li key={p} className="flex gap-2"><span className="text-brand">•</span><Theory text={p} /></li>)}</ul>
          <h3 className="font-semibold text-ink mt-4 mb-1">Uji ingatan</h3>
          <p className="text-xs text-muted mb-2">Jawab dulu, baru buka.</p>
          {r.tanya.map(([q, a]) => (
            <details key={q} className="group mb-2 rounded-lg border border-line p-2">
              <summary className="flex gap-2 cursor-pointer"><span className="text-brand group-open:rotate-90">▸</span><Theory text={q} /></summary>
              <div className="mt-2 text-body"><Theory text={a} /></div>
            </details>
          ))}
        </>}
        {tab === 'Pengembangan' && <>
          <h3 className="font-semibold text-ink mb-1">Arah pendalaman</h3>
          <ol className="space-y-2">{r.kembang.map((p, i) => <li key={p} className="flex gap-2"><span className="text-brand font-semibold">{i + 1}.</span><Theory text={p} /></li>)}</ol>
          <p className="mt-3 text-xs text-muted">Ini ide awal. Periksa literatur sebelum menyebutnya sebagai celah riset. <a className="text-brand underline" href="#/referensi">Lihat referensi</a></p>
        </>}
        {tab === 'Catatan' && <>
          <label className="block font-semibold text-ink mb-1" htmlFor="catatan">Catatan saya</label>
          <textarea id="catatan" className="input min-h-48" value={note} onChange={(e) => write(e.target.value)} placeholder="Tulis ringkasan dengan bahasa sendiri, atau pertanyaan untuk promotor." />
          <p className="mt-1 text-xs text-muted">{fail ? 'Gagal menyimpan: penyimpanan browser penuh atau diblokir.' : 'Tersimpan otomatis di browser ini saja.'}</p>
        </>}
      </div>
    </section>
  )
}
