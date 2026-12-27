import { useEffect, useState } from 'react'
import { labs, modules } from './content'
import Dashboard from './pages/Dashboard'
import Module from './pages/Module'
import LabPage from './pages/LabPage'
import { Account, References } from './pages/Other'

export default function App() {
  const [hash, setHash] = useState(location.hash)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const f = () => { setHash(location.hash); setOpen(false); scrollTo(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  const [, page = '', id = ''] = hash.split('/')
  const link = (to: string, label: string) => (
    <a key={to} href={to} className={`block rounded px-2 py-1 ${hash === to ? 'bg-teal-700 text-white' : 'hover:bg-slate-800'}`}>{label}</a>
  )
  return (
    <div className="md:flex min-h-screen">
      <nav className="bg-slate-900 text-slate-200 text-sm p-3 md:w-64 md:shrink-0">
        <div className="flex items-center justify-between">
          <a href="#/" className="font-bold text-lg text-white">SEISML LAB</a>
          <button className="md:hidden px-2 py-1 border border-slate-600 rounded" onClick={() => setOpen(!open)}>Menu</button>
        </div>
        <div className={`${open ? 'block' : 'hidden'} md:block`}>
          {link('#/', 'Dashboard')}
          <p className="mt-3 px-2 text-xs uppercase text-slate-400">Learning Center</p>
          {modules.map(([m, t], i) => link(`#/belajar/${m}`, `${i + 1}. ${t}`))}
          {['Proses', 'Interpretasi', 'Machine Learning'].map((g) => (
            <div key={g}>
              <p className="mt-3 px-2 text-xs uppercase text-slate-400">Lab {g}</p>
              {labs.filter((l) => l.group === g).map((l) => link(`#/lab/${l.id}`, l.title))}
            </div>
          ))}
          <div className="mt-3 border-t border-slate-700 pt-2">{link('#/referensi', 'Referensi')}{link('#/akun', 'Akun')}</div>
        </div>
      </nav>
      <main className="flex-1 min-w-0 p-4 md:p-6">
        {page === 'belajar' ? <Module key={id} id={id} /> : page === 'lab' ? <LabPage key={id} id={id} />
          : page === 'referensi' ? <References /> : page === 'akun' ? <Account /> : <Dashboard />}
      </main>
    </div>
  )
}
