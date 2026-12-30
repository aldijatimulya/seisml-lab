import { useEffect, useMemo, useState } from 'react'
import { ChartColumn, Maximize2 } from 'lucide-react'
import Plot, { type Figure } from '../lib/Plot'

type Preview = { mag: number; dist: number; p: number; s: number; comps: number[][]; z: number[]; section: { dist: number; p: number; y: number[] }[] }

/** STFT jendela Hann 128 sampel (fs 50 Hz setelah diturunkan sampelnya). */
function spectrogram(z: number[]): Figure {
  const N = 128, hop = 16, fs = 50
  const cols: number[][] = [], t: number[] = []
  for (let s = 0; s + N <= z.length; s += hop) {
    cols.push(Array.from({ length: N / 2 }, (_, k) => {
      let re = 0, im = 0
      for (let n = 0; n < N; n++) {
        const v = z[s + n] * (0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (N - 1)))
        re += v * Math.cos((2 * Math.PI * k * n) / N); im -= v * Math.sin((2 * Math.PI * k * n) / N)
      }
      return 10 * Math.log10(re * re + im * im + 1e-8)
    }))
    t.push((s + N / 2) / fs)
  }
  const f = Array.from({ length: N / 2 }, (_, k) => (k * fs) / N)
  return { data: [{ type: 'heatmap', x: t, y: f, z: f.map((_, k) => cols.map((c) => c[k])), colorscale: 'Jet', showscale: false }], layout: { xaxis: { title: { text: 'Waktu (s)' } }, yaxis: { title: { text: 'Hz' } } } }
}

export default function Visual() {
  const [d, setD] = useState<Preview | null>(null)
  const [tab, setTab] = useState(0)
  const [big, setBig] = useState(false)
  useEffect(() => { fetch(new URL('data/preview.json', document.baseURI)).then((r) => r.json()).then(setD).catch(() => {}) }, [])
  const fig = useMemo<Figure | null>(() => {
    if (!d) return null
    const base = { height: big ? 560 : 260, margin: { l: 45, r: 10, t: 10, b: 40 }, showlegend: false }
    let f: Figure
    if (tab === 0) f = {
      data: d.comps.map((y, i) => ({ type: 'scatter', mode: 'lines', x: y.map((_, k) => k * 0.04), y: y.map((v) => v * 0.9 + (2 - i) * 2), line: { width: 1, color: '#1f4e66' }, name: 'ENZ'[i] })),
      layout: { xaxis: { title: { text: 'Waktu (s)' } }, yaxis: { tickvals: [4, 2, 0], ticktext: ['E', 'N', 'Z'] },
        shapes: [[d.p, '#bd3a29'], [d.s, '#c8781a']].map(([x, color]) => ({ type: 'line', x0: x, x1: x, y0: 0, y1: 1, yref: 'paper', line: { color, width: 1.5, dash: 'dot' } })) },
    }
    else if (tab === 1) f = spectrogram(d.z)
    else f = {
      data: d.section.map((tr, i) => ({ type: 'scatter', mode: 'lines', x: tr.y.map((v) => v * 0.8 + i), y: tr.y.map((_, k) => k * 0.04), line: { width: 0.8, color: '#1f4e66' }, hovertext: `${tr.dist} km` })),
      layout: { xaxis: { title: { text: 'Rekaman (urut jarak episenter)' } }, yaxis: { title: { text: 'Waktu (s)' }, autorange: 'reversed' } },
    }
    return { data: f.data, layout: { ...base, ...f.layout } }
  }, [d, tab, big])
  return (
    <section className={big ? 'card fixed inset-4 z-50 overflow-auto shadow-2xl' : 'card'}>
      <div className="flex items-center gap-2"><ChartColumn className="text-brand" /><h2 className="font-bold text-ink">Visualisasi Seismik</h2>
        <button className="ml-auto cursor-pointer text-brand" aria-label={big ? 'Perkecil' : 'Perbesar'} onClick={() => setBig(!big)}><Maximize2 size={18} /></button></div>
      <div className="flex flex-wrap gap-2 my-2">{['Seismogram', 'Spektrogram', 'Record Section'].map((t, i) => (
        <button key={t} onClick={() => setTab(i)} className={`rounded-full border px-3 py-1 text-xs cursor-pointer ${tab === i ? 'bg-brand text-white border-transparent font-semibold' : 'border-line'}`}>{t}</button>
      ))}</div>
      {fig ? <Plot fig={fig} /> : <p className="text-sm text-muted h-64">Memuat rekaman…</p>}
      {d && <p className="text-[11px] text-muted">{tab === 2 ? '24 rekaman asli STEAD, stasiun TA.109C' : `Data asli STEAD: M${d.mag}, ${d.dist.toFixed(0)} km${tab === 0 ? ' · garis merah P, jingga S' : ' · komponen Z'}`} (CC BY 4.0)</p>}
    </section>
  )
}
