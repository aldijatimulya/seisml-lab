import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Activity, BookOpen, ChartColumn, CircleCheck, CloudUpload, Database, FlaskConical, FolderOpen, Play, Radar, RotateCcw, Waves, Workflow as WorkflowIcon } from 'lucide-react'
import { labs, modules } from '../content'
import { Thumb } from '../lib/art'
import Section from '../lib/Section'
import { groupName, src } from '../lib/gambar'
import { spectrum } from '../lib/spectrum'
import { moduleIcon, stepIcon } from '../lib/icons'
import { setDropped } from '../lib/drop'
import { listProgress, type Progress } from '../lib/store'
import Visual from './Visual'
import { steps } from './Workflow'

type Quake = { id: string; mag: number; place: string; time: number; depth: number; url: string }

/** Gempa terbaru di wilayah Indonesia, langsung dari katalog USGS. */
function useQuakes() {
  const [q, setQ] = useState<Quake[] | null>(null)
  const [fail, setFail] = useState(false)
  useEffect(() => {
    fetch('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&orderby=time&limit=4&minmagnitude=4&minlatitude=-11&maxlatitude=6&minlongitude=95&maxlongitude=141')
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then((j) => setQ(j.features.map((f: any) => ({ id: f.id, mag: f.properties.mag, place: f.properties.place, time: f.properties.time, depth: f.geometry.coordinates[2], url: f.properties.url }))))
      .catch(() => setFail(true))
  }, [])
  return { q, fail }
}

const slides = [['kabel-geophone', 'Menggelar kabel geofon'], ['vibroseis', 'Truk vibroseis'], ['konvoi', 'Konvoi di jalur survei'], ['pasang-geophone', 'Menanam geofon'], ['armada', 'Armada sumber']] as const

/** Foto lapangan berganti di belakang judul; pilih sendiri lewat gambar kecil. */
function Hero({ next }: { next: string }) {
  const [at, setAt] = useState(0)
  const [auto, setAuto] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!auto) return
    const id = setInterval(() => setAt((i) => (i + 1) % slides.length), 6000)
    return () => clearInterval(id)
  }, [auto])
  return (
    <section className="banner">
      {slides.map(([img], i) => <img key={img} src={src(img)} alt="" className={`transition-opacity duration-700 ${i === at ? 'opacity-100' : 'opacity-0'}`} />)}
      <div className="banner-shade" />
      <div className="relative px-6 pt-8 pb-4 md:px-10 md:pt-14">
        <h1 className="max-w-xl text-4xl md:text-5xl font-extrabold leading-[1.05] text-white">Lihat apa yang ada di bawah permukaan</h1>
        <p className="mt-4 max-w-md text-white">Pelajari metode seismik dari teori, rumus, dan kode Python sampai mengolah serta menafsirkan datanya sendiri.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className="btn2" href={`#/belajar/${next}`}><Play size={16} /> Mulai belajar</a>
          <a className="btn2" href="#/alur/akuisisi"><WorkflowIcon size={16} /> Buka lab pengolahan</a>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-end gap-2">
          <span className="mr-2 text-sm font-semibold text-white drop-shadow">{slides[at][1]}</span>
          {slides.map(([img, label], i) => (
            <button key={img} aria-label={`Tampilkan foto: ${label}`} aria-pressed={i === at} onClick={() => { setAt(i); setAuto(false) }}
              className={`h-11 w-16 cursor-pointer overflow-hidden rounded-lg border-2 transition-transform hover:-translate-y-1 ${i === at ? 'border-white' : 'border-white/40'}`}><img src={src(img)} alt="" className="h-full w-full object-cover" /></button>
          ))}
        </div>
      </div>
      <div className="spectrum" />
    </section>
  )
}

export default function Dashboard() {
  const [pr, setPr] = useState<Progress[]>([])
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { q, fail } = useQuakes()
  useEffect(() => { listProgress().then(setPr).catch(() => {}) }, [])
  const isDone = (m: string) => pr.some((p) => p.module_id === m && p.done)
  const next = modules.find(([m]) => !isDone(m))?.[0] ?? 'm1'
  const open = (f?: File | null) => { if (!f) return; setDropped(f); location.hash = '#/lab/data' }
  const when = (t: number) => new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
  const stats = [
    [BookOpen, modules.length, 'Modul pembelajaran', '#3b3295', '#1a6fb5'], [FlaskConical, labs.length, 'Lab interaktif', '#135f9e', '#08807f'],
    [Database, 100, 'Rekaman gempa asli', '#0a7468', '#4f7f2a'], [Waves, 714, 'Pick refraksi asli', '#9a5c0c', '#b03a26'],
  ] as const
  const cards = [
    ['m1', 'Memahami dasar gelombang dan penjalarannya.'], ['m2', 'Geometri survei dan format SEG-Y, miniSEED.'],
    ['m4', 'Menafsirkan struktur bawah permukaan.'], ['m6', 'Menerapkan ML dalam analisis data seismik.'],
  ]
  const layer = (c: string) => ({ '--layer': `var(--color-${c})` }) as CSSProperties
  return (
    <div className="space-y-4 max-w-[1400px] mx-auto">
      <Hero next={next} />

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-[repeat(4,1fr)_1.8fr] gap-3">
        {stats.map(([Icon, n, label, from, to]) => (
          <div key={label} className="card grad flex items-center gap-3 !py-3" style={{ '--from': from, '--to': to } as CSSProperties}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/20"><Icon size={23} /></span><div><div className="font-display text-2xl font-bold">{n}</div><div className="text-xs">{label}</div></div></div>
        ))}
        <div className="card !py-3 col-span-2 md:col-span-4 xl:col-span-1 text-sm">
          <div className="font-semibold text-ink flex items-center gap-2"><Activity size={17} className="text-seisred" /> Aktivitas seismik Indonesia</div>
          {q?.[0] ? <a className="block mt-1 hover:text-brand" href={q[0].url} target="_blank" rel="noreferrer">M {q[0].mag.toFixed(1)}, {q[0].place}. <span className="text-brand underline">Lihat detail</span></a>
            : <p className="mt-1 text-muted">{fail ? 'Data USGS tidak dapat dimuat.' : q ? 'Tidak ada gempa M≥4 dalam katalog.' : 'Memuat data USGS…'}</p>}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <section className="card !p-0 overflow-hidden">
          <h2 className="text-lg font-bold px-4 py-3">Coba tembakkan sumber seismik</h2>
          <Section />
        </section>
        <section className="card flex flex-col">
          <div className="flex items-baseline gap-2 mb-3"><h2 className="text-lg font-bold">Galeri seismik</h2><a className="ml-auto text-sm font-semibold text-brand hover:underline" href="#/galeri">Semua gambar</a></div>
          <div className="grid grid-cols-2 gap-3 grow auto-rows-fr">{([['prinsip', 'skema-refleksi'], ['darat', 'vibroseis'], ['laut', 'kapal-survei'], ['citra', 'atribut']] as const).map(([g, img]) => (
            <a key={g} href={`#/galeri/${g}`} className="lift relative min-h-32 overflow-hidden rounded-xl border border-line">
              <img src={src(img)} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14195a] to-transparent px-3 pt-8 pb-2 text-sm font-semibold text-white">{groupName[g]}</span>
            </a>
          ))}</div>
        </section>
      </div>

      <section className="card">
        <div className="flex flex-wrap items-baseline gap-x-3 mb-3"><h2 className="text-lg font-bold">Alur pengolahan seismik</h2><span className="text-sm text-muted">Sepuluh tahap, dari akuisisi sampai interpretasi</span></div>
        <ol className="grid grid-cols-2 md:grid-cols-5 gap-2">{steps.map((s, i) => { const Icon = stepIcon[s.id]; return <li key={s.id} style={{ '--layer': spectrum[i] } as CSSProperties}><a href={`#/alur/${s.id}`} className="lift block h-full rounded-xl border border-line border-t-4 border-t-(--layer) p-3">
          <span className="tile mb-2"><Icon size={17} /></span><span className="block text-sm font-semibold text-ink">{i + 1}. {s.title}</span><span className="block text-xs text-muted">{s.desc}</span></a></li> })}</ol>
      </section>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <section className="card" style={layer('sand')}>
          <div className="flex items-center gap-3 mb-3"><span className="tile"><BookOpen size={18} /></span><div><h2 className="text-lg font-bold">Learning Center</h2><p className="text-xs text-muted">Konsep seismik dari dasar sampai lanjutan</p></div>
            <a className="ml-auto text-sm font-semibold text-brand hover:underline" href="#/belajar/m1">Semua modul</a></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(([m, desc], i) => { const Icon = moduleIcon[m]; return (
              <article key={m} className="lift rounded-xl border border-line flex flex-col overflow-hidden">
                <Thumb kind={i} />
                <div className="p-3 flex flex-col grow">
                  <h3 className="font-semibold text-sm flex gap-2"><Icon size={17} className="shrink-0 text-sand" />{modules.find(([x]) => x === m)![1]}</h3>
                  <p className="text-xs text-muted mt-1 grow">{desc}</p>
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <div className="grow"><span>{isDone(m) ? '100%' : '0%'}</span><div className="h-1.5 rounded bg-soft"><div className="h-1.5 rounded bg-brand" style={{ width: isDone(m) ? '100%' : 0 }} /></div></div>
                    <a className="btn !px-3 !py-1 !text-xs" href={`#/belajar/${m}`}>{isDone(m) ? <RotateCcw size={13} /> : <Play size={13} />}{isDone(m) ? 'Ulangi' : 'Mulai'}</a>
                  </div>
                </div>
              </article>
            ) })}
          </div>
        </section>
        <Visual />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card">
          <h2 className="text-lg font-bold flex items-center gap-2"><span className="tile"><FlaskConical size={18} /></span>Laboratorium cepat</h2>
          <p className="text-xs text-muted my-2">Buka dan analisis data seismik Anda sendiri</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <button className={`lift rounded-xl border-2 border-dashed p-3 text-center text-xs cursor-pointer ${over ? 'border-brand bg-soft' : 'border-line'}`}
              onClick={() => input.current!.click()} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); open(e.dataTransfer.files[0]) }}>
              <CloudUpload className="mx-auto mb-2 text-brand" size={30} /><b>Seret file ke sini</b><br />atau <span className="text-brand underline">pilih file</span>
            </button>
            <input ref={input} type="file" hidden accept=".sgy,.segy,.mseed,.miniseed,.msd,.csv,.txt" onChange={(e) => open(e.target.files?.[0])} />
            <ul className="text-xs space-y-1.5">{['SEG-Y, miniSEED, CSV', 'Filter dan dekonvolusi', 'Analisis sinyal', 'Visualisasi data'].map((t) => <li key={t} className="flex gap-2 items-center"><CircleCheck size={15} className="text-moss shrink-0" />{t}</li>)}</ul>
          </div>
          <a className="btn mt-4" href="#/lab/data"><FolderOpen size={16} />Mulai analisis</a>
        </section>
        <section className="card">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-2" ><span className="tile" style={layer('seisred')}><ChartColumn size={18} /></span>Gempa terbaru (USGS)</h2>
          {!q && <p className="text-sm text-muted">{fail ? 'Tidak dapat terhubung ke USGS. Coba muat ulang.' : 'Memuat…'}</p>}
          <ul className="divide-y divide-line">{q?.map((e) => (
            <li key={e.id}><a className="flex gap-3 py-2 items-start transition-transform hover:translate-x-1 hover:text-brand" href={e.url} target="_blank" rel="noreferrer">
              <span className={`font-display font-bold text-white rounded-lg w-10 py-1 text-center shrink-0 ${e.mag >= 5 ? 'bg-seisred' : 'bg-sand'}`}>{e.mag.toFixed(1)}</span><span className="min-w-0 text-sm">{e.place}<span className="block text-xs text-muted">{when(e.time)}, kedalaman {e.depth.toFixed(0)} km</span></span></a></li>
          ))}</ul>
        </section>
        <section className="card flex flex-col">
          <div className="overflow-hidden rounded-xl"><Thumb kind={2} /></div>
          <h2 className="text-lg font-bold mt-3">Simulasi gelombang seismik</h2>
          <p className="text-sm text-muted grow">Lihat gelombang merambat, memantul, dan diteruskan pada batas lapisan.</p>
          <a className="btn2 mt-3 self-start" href="#/lab/gelombang"><Radar size={16} />Jalankan simulasi</a>
        </section>
      </div>
    </div>
  )
}
