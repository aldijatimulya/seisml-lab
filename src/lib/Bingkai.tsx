import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'
import { src, type Pic } from './gambar'

/** Judul halaman di atas foto, dengan gradasi warna penampang seismik. */
export function Banner({ img, icon, title, children }: { img: string; icon: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="banner">
      <img src={src(img)} alt="" />
      <div className="banner-shade" />
      <div className="relative flex items-center gap-4 p-5 md:p-7">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/40 text-white">{icon}</span>
        <div className="min-w-0"><h1 className="text-2xl md:text-3xl font-bold text-white">{title}</h1>{children && <p className="text-sm text-white/90 max-w-2xl">{children}</p>}</div>
      </div>
      <div className="spectrum" />
    </header>
  )
}

/** Kisi gambar; klik untuk memperbesar dan menelusuri. */
export function Figures({ list, className = 'sm:grid-cols-2' }: { list: Pic[]; className?: string }) {
  const [at, setAt] = useState<number | null>(null)
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (at !== null && !box.current!.open) box.current!.showModal() }, [at])
  useEffect(() => setAt(null), [list[0]?.id])
  const step = (d: number) => setAt((i) => (i! + d + list.length) % list.length)
  const cur = at === null ? null : list[at]
  return (
    <>
      <div className={`grid gap-3 ${className}`}>{list.map((p, i) => (
        <figure key={p.id} className="lift overflow-hidden rounded-xl border border-line bg-white">
          <button className="group relative block w-full cursor-zoom-in" onClick={() => setAt(i)} aria-label={`Perbesar: ${p.judul}`}>
            <img src={src(p.id)} alt={p.judul} loading="lazy" className="h-48 w-full object-contain bg-soft" />
            <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-ink/75 text-white opacity-70 group-hover:opacity-100"><Maximize2 size={15} /></span>
          </button>
          <figcaption className="p-3 text-xs text-muted"><b className="block text-sm text-ink">{p.judul}</b>{p.ket}{p.sumber && <span className="block mt-1">Sumber: {p.sumber}</span>}</figcaption>
        </figure>
      ))}</div>
      {cur && (
        <dialog ref={box} className="lightbox" onClose={() => setAt(null)} onClick={(e) => e.target === box.current && box.current!.close()}
          onKeyDown={(e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1) }}>
          <img src={src(cur.id)} alt={cur.judul} className="mx-auto max-h-[68vh] w-auto max-w-full rounded-lg" />
          <p className="mt-3 text-sm"><b className="text-ink">{cur.judul}.</b> {cur.ket}{cur.sumber && ` Sumber: ${cur.sumber}.`}</p>
          <div className="mt-3 flex items-center gap-2">
            <button className="btn2 !px-3" onClick={() => step(-1)}><ChevronLeft size={16} />Sebelumnya</button>
            <button className="btn2 !px-3" onClick={() => step(1)}>Berikutnya<ChevronRight size={16} /></button>
            <span className="text-xs text-muted">{at! + 1} dari {list.length}</span>
            <button className="btn ml-auto !px-3" onClick={() => box.current!.close()}><X size={16} />Tutup</button>
          </div>
        </dialog>
      )}
    </>
  )
}
