import { useEffect, useState, type CSSProperties } from 'react'
import { iconFor } from './lib/icons'
import { groupName } from './lib/gambar'
import Gallery from './pages/Gallery'
import { Activity, BookOpen, ChevronDown, Cpu, Database, FileText, FlaskConical, House, Images, Info, Layers, Menu, Radar, Workflow as Workflow_icon, Search, UserRound } from 'lucide-react'
import { labs, modules } from './content'
import { user } from './lib/store'
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import Module from './pages/Module'
import Workflow, { steps } from './pages/Workflow'
import LabPage from './pages/LabPage'
import { Account, References } from './pages/Other'

type Item = [string, string]
const lab = (...ids: string[]): Item[] => ids.map((id) => [`#/lab/${id}`, labs.find((l) => l.id === id)!.title])
// tiap kelompok menu punya warna "lapisan" sendiri, seperti kolom stratigrafi
const groups: [string, typeof BookOpen, string, Item[]][] = [
  ['Learning Center', BookOpen, '#f5bd3c', modules.map(([m, t], i) => [`#/belajar/${m}`, `${i + 1}. ${t}`])],
  ['Processing Lab', Workflow_icon, '#ff9a5c', steps.map((s, i) => [`#/alur/${s.id}`, `${i + 1}. ${s.title}`])],
  ['Seismic Laboratory', FlaskConical, '#93d16f', lab('sinyal', 'dekonvolusi')],
  ['Data Explorer', Database, '#4fd0c9', lab('data', 'picking-nyata')],
  ['Interpretation', Layers, '#77bbf7', lab('refraksi', 'refleksi', 'migrasi', 'tomografi', 'seismologi')],
  ['AI Seismology', Cpu, '#bfaef8', lab('ml-regresi', 'ml-klasifikasi', 'ml-clustering', 'cnn-picking')],
  ['Simulation Center', Radar, '#ff8d7e', lab('gelombang')],
  ['Galeri', Images, '#f7a8c4', Object.entries(groupName).map(([k, n]) => [`#/galeri/${k}`, n] as Item)],
  ['Research Hub', FileText, '#b9ccdd', [['#/riwayat', 'Riwayat Eksperimen']]],
  ['Documentation', Info, '#b9ccdd', [['#/referensi', 'Referensi'], ['#/akun', 'Akun']]],
]
const layer = (c: string) => ({ '--layer': c }) as CSSProperties
const everything = groups.flatMap(([g, , color, items]) => items.map(([href, label]) => {
  const l = labs.find((x) => href === `#/lab/${x.id}`)
  return { href, label, color, group: g, text: `${label} ${l?.desc ?? ''} ${g}`.toLowerCase() }
}))

export default function App() {
  const [hash, setHash] = useState(location.hash)
  const [menu, setMenu] = useState(false)
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [q, setQ] = useState('')
  const [email, setEmail] = useState<string | null>(null)
  useEffect(() => {
    const f = () => { setHash(location.hash); setMenu(false); setQ(''); scrollTo(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { user().then((u) => setEmail(u?.email ?? null)) }, [hash])
  const [, page = '', id = ''] = hash.split('/')
  const hits = q.trim() ? everything.filter((e) => e.text.includes(q.trim().toLowerCase())).slice(0, 8) : []
  const home = !page
  return (
    <div className="md:flex min-h-screen">
      <nav className="depth text-sm p-3 md:w-68 md:shrink-0 md:sticky md:top-0 md:h-screen md:overflow-y-auto">
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/35 text-white"><Activity size={24} /></span>
          <a href="#/" className="leading-tight"><span className="block font-display font-extrabold text-lg text-white">SEISML LAB</span><span className="text-xs text-white/80">Belajar dan riset seismik</span></a>
          <button className="btn2 md:hidden ml-auto !p-2" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Menu size={18} /></button>
        </div>
        <div className={`${menu ? 'block' : 'hidden'} md:block mt-4 space-y-0.5`}>
          <a href="#/" aria-current={home ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-2 py-1.5 font-semibold ${home ? 'bg-white/20' : 'hover:bg-white/12'}`}><span className="tile"><House size={17} /></span> Dashboard</a>
          {groups.map(([name, Icon, color, items]) => {
            const active = items.some(([h]) => h === hash)
            const show = open[name] ?? active
            return (
              <div key={name} style={layer(color)}>
                <button className={`w-full flex items-center gap-3 rounded-xl px-2 py-1.5 cursor-pointer font-semibold hover:bg-white/12 ${active ? 'bg-white/15' : ''}`} aria-expanded={show} onClick={() => setOpen({ ...open, [name]: !show })}>
                  <span className="tile"><Icon size={17} /></span><span className="grow text-left">{name}</span><ChevronDown size={16} className={`text-white/70 transition-transform ${show ? 'rotate-180' : ''}`} />
                </button>
                {show && <div className="ml-6 my-1 border-l-4 pl-2" style={{ borderColor: color }}>{items.map(([h, t]) => {
                  const Sub = iconFor(h), on = hash === h
                  return <a key={h} href={h} aria-current={on ? 'page' : undefined} className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] transition-all hover:translate-x-1 ${on ? 'bg-white text-ink font-semibold shadow' : 'text-white/90 hover:bg-white/12'}`}>
                    <Sub size={15} className={`shrink-0 ${on ? 'text-brand' : 'text-(--layer)'}`} />{t}</a>
                })}</div>}
              </div>
            )
          })}
        </div>
      </nav>
      <div className="flex-1 min-w-0">
        <header className="flex items-center gap-3 px-4 md:px-6 py-3">
          <div className="relative w-full max-w-lg">
            <Search size={18} className="absolute left-4 top-2.5 text-brand" />
            <input className="input !rounded-xl !py-2 !pl-11" type="search" aria-label="Cari" placeholder="Cari materi, lab, atau topik…" value={q}
              onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) location.hash = hits[0].href; if (e.key === 'Escape') setQ('') }} />
            {q.trim() && <div className="absolute z-40 mt-1 w-full card !p-1">{hits.length ? hits.map((h) => { const Hit = iconFor(h.href); return <a key={h.href} href={h.href} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-soft" style={layer(h.color)}><Hit size={15} className="shrink-0 text-brand" />{h.label}<span className="ml-auto text-xs text-muted">{h.group}</span></a> }) : <p className="px-3 py-1.5 text-sm text-muted">Tidak ditemukan.</p>}</div>}
          </div>
          <a href="#/akun" aria-label="Akun" title={email ?? 'Belum login'} className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink font-bold text-white">{email ? email.slice(0, 2).toUpperCase() : <UserRound size={18} />}</a>
        </header>
        <main key={hash} className="page-in px-4 md:px-6 pb-6">
          {page === 'galeri' ? <Gallery id={id} /> : page === 'alur' ? <Workflow id={id} /> : page === 'belajar' ? <Module key={id} id={id} /> : page === 'lab' ? <LabPage key={id} id={id} />
            : page === 'referensi' ? <References /> : page === 'akun' ? <Account /> : page === 'riwayat' ? <History /> : <Dashboard />}
        </main>
      </div>
    </div>
  )
}
