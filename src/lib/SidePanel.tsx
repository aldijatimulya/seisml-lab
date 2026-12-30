import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import { ListTree } from 'lucide-react'

/** Daftar isi yang dibaca dari judul h2 pada kolom materi. */
export function Toc({ target }: { target: RefObject<HTMLDivElement | null> }) {
  const [heads, setHeads] = useState<HTMLHeadingElement[]>([])
  useEffect(() => { setHeads([...(target.current?.querySelectorAll('h2') ?? [])]) }, [target])
  return (
    <nav className="card text-sm" aria-label="Daftar isi">
      <h2 className="font-semibold text-ink flex items-center gap-2 mb-2"><ListTree size={16} className="text-brand" /> Daftar isi</h2>
      {heads.map((h, i) => <button key={i} className="block w-full text-left rounded px-2 py-1 text-body hover:bg-soft hover:text-brand cursor-pointer" onClick={() => h.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{h.textContent}</button>)}
    </nav>
  )
}

/** Kolom kanan: tetap terlihat di layar lebar, turun ke bawah materi di layar sempit. */
export const Aside = ({ children }: { children: ReactNode }) =>
  <aside className="no-print space-y-4 min-w-0 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto">{children}</aside>

export const columns = 'grid items-start gap-4 max-w-[1400px] grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_360px]'
