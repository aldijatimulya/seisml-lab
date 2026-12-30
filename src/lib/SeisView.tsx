import { useEffect, useRef, useState } from 'react'

/** Tampilan data seismik di kanvas: wiggle atau densitas, dengan kurva, penanda, dan klik. */
export type Overlay = { label: string; color: string; width?: number; pts: [number, number][] }
export type View = {
  data: string; nx: number; nt: number; x: number[]; dt: number; title: string; xlabel?: string
  mode: 'wiggle' | 'density'; cmap?: 'gray' | 'seis' | 'jet'; positive?: boolean; half?: boolean; clickable?: boolean
  overlays?: Overlay[]; marks?: [number, number][]
}
export const decode = (s: string) => new Int8Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer)

function color(v: number, cmap: string): [number, number, number] {
  const c = (a: number) => Math.max(0, Math.min(255, Math.round(a)))
  if (cmap === 'jet') return [c(382 - Math.abs(v * 1020 - 765)), c(382 - Math.abs(v * 1020 - 510)), c(382 - Math.abs(v * 1020 - 255))]
  const u = Math.max(-1, Math.min(1, v * 1.6))
  if (cmap === 'seis') return u > 0 ? [c(245 - 150 * u), c(242 - 215 * u), c(232 - 220 * u)] : [c(245 + 215 * u), c(242 + 175 * u), c(232 + 90 * u)]
  const g = c(150 - 150 * u)
  return [g, g, g]
}

export default function SeisView({ v, labels = true, onPick }: { v: View; labels?: boolean; onPick?: (x: number, t: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [w, setW] = useState(600)
  const H = 420, mL = 46, mR = 8, mT = 8, mB = 34
  const x0 = v.x[0], x1 = v.x[v.x.length - 1], tmax = (v.nt - 1) * v.dt
  const gap = (x1 - x0) / Math.max(v.nx - 1, 1)
  const xa = x0 - gap, xb = x1 + gap
  const X = (x: number) => mL + ((x - xa) / (xb - xa)) * (w - mL - mR)
  const Y = (t: number) => mT + (t / tmax) * (H - mT - mB)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.floor(e.contentRect.width))))
    ro.observe(ref.current!.parentElement!)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const cv = ref.current!, dpr = window.devicePixelRatio || 1
    cv.width = w * dpr; cv.height = H * dpr
    const g = cv.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, H)
    const d = decode(v.data), ph = H - mT - mB
    if (v.mode === 'density') {
      const img = new ImageData(v.nx, v.nt)
      for (let i = 0; i < v.nx; i++) for (let j = 0; j < v.nt; j++) {
        const a = d[i * v.nt + j] / 127
        const [r, gg, b] = color(v.positive ? Math.max(a, 0) : a, v.cmap ?? 'gray')
        img.data.set([r, gg, b, 255], (j * v.nx + i) * 4)
      }
      const off = document.createElement('canvas'); off.width = v.nx; off.height = v.nt
      off.getContext('2d')!.putImageData(img, 0, 0)
      g.drawImage(off, X(x0 - gap / 2), mT, X(x1 + gap / 2) - X(x0 - gap / 2), ph)
    } else {
      const amp = Math.abs(X(x0 + gap) - X(x0)) * 1.3
      g.lineWidth = 0.6; g.strokeStyle = '#111'; g.fillStyle = '#111'
      for (let i = 0; i < v.nx; i++) {
        const base = X(v.x[i])
        const px = (j: number) => base + Math.max(-1, Math.min(1, d[i * v.nt + j] / 127)) * amp
        g.beginPath(); g.moveTo(base, Y(0))
        for (let j = 0; j < v.nt; j++) g.lineTo(Math.max(px(j), base), Y(j * v.dt))
        g.lineTo(base, Y(tmax)); g.fill()
        g.beginPath()
        for (let j = 0; j < v.nt; j++) g.lineTo(px(j), Y(j * v.dt))
        g.stroke()
      }
    }
    // sumbu
    g.fillStyle = '#334155'; g.strokeStyle = '#94a3b8'; g.lineWidth = 1; g.font = '11px system-ui'
    g.strokeRect(mL, mT, w - mL - mR, ph)
    g.textAlign = 'right'
    for (let t = 0; t <= tmax + 1e-9; t += tmax / 8) g.fillText(String(Math.round(t * 1000)), mL - 5, Y(t) + 4)
    g.textAlign = 'center'
    const n = w < 450 ? 4 : 6
    for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n; g.fillText(String(Math.round(x)), X(x), H - mB + 14) }
    g.fillText(v.xlabel ?? '', mL + (w - mL - mR) / 2, H - 6)
    g.save(); g.translate(11, mT + ph / 2); g.rotate(-Math.PI / 2); g.fillText('Waktu (ms)', 0, 0); g.restore()
    // kurva dan penanda
    g.save(); g.beginPath(); g.rect(mL, mT, w - mL - mR, ph); g.clip()
    if (labels) {
      const used: number[] = []
      for (const o of v.overlays ?? []) {
        g.strokeStyle = o.color; g.lineWidth = o.width ?? 2; g.beginPath()
        let prev: number | null = null
        const step = Math.abs(o.pts.length > 1 ? o.pts[1][0] - o.pts[0][0] : 0) * 4 + 1e-9
        for (const [x, t] of o.pts) {
          if (prev === null || Math.abs(x - prev) > Math.max(step, 30)) g.moveTo(X(x), Y(t)); else g.lineTo(X(x), Y(t))
          prev = x
        }
        g.stroke()
        if (o.label && o.pts.length && !used.includes(o.label.length * 1000 + o.color.charCodeAt(1))) {
          used.push(o.label.length * 1000 + o.color.charCodeAt(1))
          const [x, t] = o.pts[Math.floor(o.pts.length * 0.8)]
          g.font = 'bold 11px system-ui'; const tw = g.measureText(o.label).width + 8
          const lx = Math.min(Math.max(X(x) - tw / 2, mL + 2), w - mR - tw - 2)
          g.fillStyle = '#fff'; g.fillRect(lx, Y(t) - 19, tw, 15); g.strokeStyle = o.color; g.lineWidth = 1; g.strokeRect(lx, Y(t) - 19, tw, 15)
          g.fillStyle = o.color; g.textAlign = 'left'; g.fillText(o.label, lx + 4, Y(t) - 8)
        }
      }
    }
    g.strokeStyle = '#dc2626'; g.lineWidth = 2
    for (const [x, t] of v.marks ?? []) { g.beginPath(); g.moveTo(X(x) - 4, Y(t)); g.lineTo(X(x) + 4, Y(t)); g.stroke() }
    g.restore()
  }, [v, w, labels])

  const click = (e: React.MouseEvent) => {
    if (!onPick) return
    const r = ref.current!.getBoundingClientRect()
    const x = xa + ((e.clientX - r.left - mL) / (w - mL - mR)) * (xb - xa)
    const t = ((e.clientY - r.top - mT) / (H - mT - mB)) * tmax
    if (t >= 0 && t <= tmax && x >= xa && x <= xb) onPick(x, t)
  }
  return (
    <figure className="min-w-0">
      <figcaption className="text-sm font-semibold text-ink mb-1">{v.title}</figcaption>
      <div className="min-w-0 overflow-hidden rounded-lg">
        <canvas ref={ref} style={{ width: w, height: H, display: 'block', cursor: onPick ? 'crosshair' : 'default' }} onClick={click} role="img" aria-label={v.title} />
      </div>
    </figure>
  )
}
