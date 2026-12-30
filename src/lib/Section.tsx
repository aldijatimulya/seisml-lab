/** Penampang bawah permukaan interaktif: klik untuk menembakkan sumber, lihat muka gelombang dan geofon merespons. */
import { useEffect, useRef, useState } from 'react'
import { Hand, Zap } from 'lucide-react'

const W = 720, H = 360, SURF = 78, R1 = 190, V = 260 // px per detik (skematik)
const geo = Array.from({ length: 17 }, (_, i) => 40 + i * 40)
const ricker = (t: number) => { const a = (Math.PI * 9 * t) ** 2; return (1 - 2 * a) * Math.exp(-a) }

export default function Section() {
  const [src, setSrc] = useState(220)
  const [shot, setShot] = useState(0)
  const [t, setT] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.75 : 0))
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let id = 0
    const t0 = performance.now()
    const step = (now: number) => {
      const s = Math.min(1.9, (now - t0) / 1000)
      setT(s)
      if (s < 1.9) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [shot])

  const fire = (x: number) => { setSrc(Math.round(Math.max(30, Math.min(W - 30, x)))); setShot((n) => n + 1) }
  const d = R1 - SURF
  const r = V * t
  return (
    <figure className="relative">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block w-full h-auto cursor-crosshair select-none" role="img" aria-label="Penampang seismik: sumber, geofon, dan muka gelombang"
        onClick={(e) => { const b = svg.current!.getBoundingClientRect(); fire(((e.clientX - b.left) / b.width) * W) }}>
        <defs><clipPath id="earth"><rect y={SURF} width={W} height={H - SURF} /></clipPath><clipPath id="top"><rect y={SURF} width={W} height={d} /></clipPath></defs>
        <rect width={W} height={H} fill="#eef6fa" />
        {/* lapisan batuan dengan satu sesar */}
        <rect y={SURF} width={W} height={H - SURF} fill="#f1d9a0" />
        <path d={`M0 ${R1} L430 ${R1} L455 ${R1 + 26} L${W} ${R1 + 26} V${H} H0Z`} fill="#dea876" />
        <path d={`M0 252 L470 252 L495 282 L${W} 282 V${H} H0Z`} fill="#aebd8b" />
        <path d={`M0 312 L520 312 L542 338 L${W} 338 V${H} H0Z`} fill="#8f9bb8" />
        <path d="M415 150 L575 360" stroke="#bd3a29" strokeWidth="2" strokeDasharray="7 5" />
        <path d={`M0 ${SURF} H${W}`} stroke="#4a6b35" strokeWidth="4" />
        {/* muka gelombang langsung dan pantulan (sumber bayangan) */}
        <g clipPath="url(#earth)" fill="none">
          {[0, 26, 52].map((lag, i) => r - lag > 0 && <circle key={i} cx={src} cy={SURF} r={r - lag} stroke="#1f64ad" strokeWidth={3 - i} strokeOpacity={Math.max(0, 0.9 - i * 0.25 - t * 0.35)} />)}
        </g>
        <g clipPath="url(#top)" fill="none">
          {[0, 26].map((lag, i) => r - lag > d && <circle key={i} cx={src} cy={SURF + 2 * d} r={r - lag} stroke="#bd3a29" strokeWidth={3 - i} strokeOpacity={Math.max(0, 1 - t * 0.4)} />)}
        </g>
        {/* geofon dengan jejak rekaman di atasnya */}
        {geo.map((x) => {
          const off = Math.abs(x - src)
          const direct = off / V, refl = Math.hypot(off, 2 * d) / V
          const pts = Array.from({ length: 56 }, (_, k) => {
            const tk = (k / 55) * 1.8
            const a = tk <= t ? 11 * ricker(tk - direct - 0.08) * Math.exp(-off / 700) + 9 * ricker(tk - refl - 0.08) : 0
            return `${(x + a).toFixed(1)},${(SURF - 12 - k).toFixed(1)}`
          })
          const lit = t > direct && t < direct + 0.35
          return <g key={x}>
            <path d={'M' + pts.join('L')} fill="none" stroke="#33475b" strokeWidth="1.2" />
            <path d={`M${x - 6} ${SURF - 9} h12 l-6 10z`} fill={lit ? '#bd3a29' : '#122b3c'} />
          </g>
        })}
        <circle cx={src} cy={SURF} r={8} fill="#bd3a29" stroke="#fff" strokeWidth="2.5" />
        <g className="text-[22px] sm:text-xs font-semibold" fill="#3c2f1c">
          <text x="10" y={SURF + 20}>Lapisan lapuk</text><text x="10" y={R1 + 20}>Batupasir</text><text x="10" y="272">Serpih</text><text x="10" y="332">Batuan dasar</text>
          <text x="582" y="354" fill="#122b3c">Sesar</text>
        </g>
      </svg>
      <figcaption className="flex flex-wrap items-center gap-2 px-4 py-2 text-xs text-muted border-t border-line bg-white">
        <Hand size={14} className="text-brand" /> Klik penampang untuk memindahkan sumber. Biru: gelombang langsung; merah: pantulan. Skematik.
        <button className="btn2 !py-1 !px-3 ml-auto" onClick={() => fire(src)}><Zap size={14} />Tembak lagi</button>
      </figcaption>
    </figure>
  )
}
